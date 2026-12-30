"""Static calculation and ruler notes for individual length results."""
from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction

CM = Decimal("2.54")
MM = CM * 10
SCALES = (8, 16, 32, 64)


def _num(x):
    text = format(x, "f")
    return text.rstrip("0").rstrip(".") if "." in text else text


def _round(x, places=0):
    return x.quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)


def _mixed(mark):
    whole, part = divmod(mark, 1)
    if not part:
        return str(whole)
    return f"{whole} {part}" if whole else str(part)


def _error_text(offset):
    """Signed millimeters. A small nonzero difference must not read as exact."""
    if not offset:
        return "Exact"
    value = _round(abs(offset), 2)
    if not value:
        value = _round(abs(offset), 6)
        if not value:
            return "&lt;0.000001 " + ("over" if offset > 0 else "short")
        value = _num(value)
    return ("+" if offset > 0 else "−") + str(value)


def ruler_rows(mm):
    """Return (divisions per inch, reduced mark, signed mm error, half-step)."""
    # Work directly from the input, never from a displayed inch approximation.
    inches = Fraction(mm) / Fraction(MM)
    for divisions in SCALES:
        count, remainder = divmod(inches * divisions, 1)
        half = Fraction(1, 2)
        tick = count + int(remainder >= half)
        error = Decimal(tick) * MM / divisions - mm
        yield divisions, Fraction(tick, divisions), error, remainder == half


def _steps(value, src, cm, inches):
    n = _num(value)
    if src == "cm":
        heading = f"How to convert {n} cm to inches"
        whole, rest = divmod(cm, CM)
        result = _round(inches, 6)
        sign = "=" if result * CM == cm else "≈"
        formula = f"{n} ÷ 2.54 {sign} {_num(result)} in"
        if not rest:
            steps = [
                f"Write the length in millimeters. {n} × 10 = {_num(cm * 10)} mm.",
                f"Each inch spans 25.4 mm. The length contains exactly {_num(whole)} "
                f"{'group' if whole == 1 else 'groups'} of 25.4 mm, with nothing left over.",
            ]
        elif not whole:
            ratio = Fraction(cm) / Fraction(CM)
            steps = [
                f"{n} cm falls below the first inch mark at 2.54 cm.",
                f"The exact fraction of an inch is {_num(cm * 10)} mm divided by 25.4 mm, "
                f"which reduces to {ratio}.",
            ]
        else:
            covered = _num(whole * CM)
            steps = [
                f"The {_num(whole)}-inch mark falls at {covered} cm. "
                f"That leaves {n} − {covered} = {_num(rest)} cm.",
                f"Divide the remaining length by 2.54 and add it to the whole inches. "
                f"{_num(whole)} + ({_num(rest)} ÷ 2.54) {sign} {_num(result)} in.",
            ]
    else:
        unit = "inch" if value == 1 else "inches"
        heading = f"How to convert {n} {unit} to centimeters"
        formula = f"{n} × 2.54 = {_num(cm)} cm"
        whole, rest = divmod(inches, 1)
        if not rest:
            base = _num(inches * Decimal("2.5"))
            extra = _num(inches * Decimal("0.04"))
            steps = [
                f"For a mental estimate, use 2.5 cm per inch. {n} × 2.5 = {base} cm.",
                f"Add back 0.04 cm for each inch. {base} + {extra} = {_num(cm)} cm exactly.",
            ]
        else:
            part = Fraction(rest)
            partial = _num(rest * CM)
            steps = [
                f"Read {n} in as {_mixed(Fraction(inches))}″. "
                f"The fractional part adds {part.numerator} × 2.54 ÷ {part.denominator} = {partial} cm."
            ]
            if whole:
                steps.append(f"Include the whole inches. {_num(whole)} × 2.54 + {partial} = {_num(cm)} cm.")
            else:
                steps.append(f"Check the mark in millimeters. {partial} × 10 = {_num(cm * 10)} mm.")
    items = "".join(f"<li>{step}</li>" for step in steps)
    return f'<h2>{heading}</h2><p class="feature">{formula}</p><ol>{items}</ol>'


def ruler_section(mm, label):
    rows = list(ruler_rows(mm))
    # Prefer the simplest available ruler when several scales give the same mark.
    scale, mark, error, _ = min(rows, key=lambda row: abs(row[2]))
    location = f"{_mixed(mark)}″"
    if error:
        side = "past" if error > 0 else "short of"
        note = (f"The closest line on these four scales is <strong>{location}</strong>. "
                f"Use a ruler marked in 1/{scale}″ steps. This line falls {_num(abs(error))} mm {side} {label}.")
    elif mark.denominator == 1:
        note = f"All four rulers line up exactly at <strong>{location}</strong>, a whole-inch mark."
    else:
        whole, rest = divmod(mark, 1)
        count = int(rest * scale)
        note = (f"Count {count} {'division' if count == 1 else 'divisions'} of 1/{scale}″ "
                f"past {whole}″ to reach <strong>{location}</strong> exactly.")
    ties = [f"1/{d}″" for d, _, _, half in rows if half]
    if ties:
        note += f" On the {ties[0]} scale the length falls exactly halfway between two marks. The table uses the higher one."
    if any(offset for _, _, offset, _ in rows):
        note += " A plus sign means the mark falls past the target. A minus sign means it falls short."
    cells = []
    for d, nearest, offset, _ in rows:
        signed = _error_text(offset)
        cells.append(f'<tr><th scope="row">1/{d}″</th><td>{_mixed(nearest)}″</td><td>{signed}</td></tr>')
    return (f'<h2>Nearest ruler marks for {label}</h2><p>{note}</p>'
            '<div class="table-wrap"><table aria-label="Inch ruler readings and signed errors">'
            '<thead><tr><th scope="col">Scale</th><th scope="col">Mark</th>'
            '<th scope="col">Error (mm)</th></tr></thead><tbody>' + "".join(cells) + '</tbody></table></div>')


def tape_precision(src, cm, inches):
    mm = cm * 10
    if src == "cm":
        short, fine = _round(inches, 2), _round(inches, 4)
        difference = short * MM - mm
        if not difference:
            q = f"Is {_num(cm)} cm exactly {_num(short)} in?"
            a = (f"Yes. Multiplying back gives {_num(short)} × 2.54 = {_num(cm)} cm. "
                 f"A field set to two decimal places can store {short} in without changing the length.")
        else:
            q = f"How close is {short} in to {_num(cm)} cm?"
            a = (f"{short} in measures {_num(short * CM)} cm, which is {_num(abs(difference))} mm "
                 f"{'too long' if difference > 0 else 'too short'}.")
            finer_error = abs(fine * MM - mm)
            if not finer_error:
                a += f" At four decimal places, {fine} in is exact."
            elif finer_error < abs(difference):
                a += f" Keeping four decimal places gives {fine} in, reducing the difference to {_num(finer_error)} mm."
            else:
                a += f" Four decimal places give the same length, {fine} in. Keep the original centimeter value for a tighter fit."
    else:
        nearest = _round(mm)
        gap = nearest - mm
        q = f"Where is {_num(inches)} in on a metric tape?"
        if not gap:
            full, ticks = divmod(nearest, 10)
            pos = (f"{ticks} {'millimeter' if ticks == 1 else 'millimeters'} past the {full} cm line"
                   if ticks else f"right on the {full} cm line")
            a = f"The mark is at {_num(mm)} mm, {pos}. No rounding is needed."
        elif abs(gap) == Decimal("0.5"):
            a = (f"{_num(mm)} mm is halfway between {nearest - 1} and {nearest} mm. "
                 f"Rounding up to {nearest} mm adds half a millimeter.")
        else:
            a = (f"The exact length is {_num(mm)} mm. The nearest whole millimeter is {nearest} mm, "
                 f"{_num(abs(gap))} mm {'past' if gap > 0 else 'short of'} the target.")
    return f"<h3>{q}</h3><p>{a}</p>"


def result_sections(value, src):
    """Return single-column AMP-compatible HTML for a positive Decimal length."""
    if src not in ("cm", "in") or not value.is_finite() or value <= 0:
        raise ValueError("Expected a positive length in cm or in")
    cm = value if src == "cm" else value * CM
    inches = value / CM if src == "cm" else value
    label = f"{_num(value)} {src}"
    return _steps(value, src, cm, inches) + ruler_section(cm * 10, label) + tape_precision(src, cm, inches)
