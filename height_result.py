"""Build standalone height explanations for the site's 3 ft to 8 ft chart."""
from decimal import Decimal, ROUND_HALF_UP


CM_PER_INCH = Decimal("2.54")
MIN_INCHES, MAX_INCHES = 36, 96


def _fmt(n):
    return format(n.normalize(), "f")


def _steps(feet, inches, total, cm):
    if inches == 0:
        return (f"<p>Each foot measures 12 inches, or 30.48 cm. With no extra inches, "
                f"multiply {feet} by 30.48 directly.</p>"
                f'<p class="feature">{feet} × 30.48 = {_fmt(cm)} cm = {_fmt(cm / 100)} m</p>')
    if inches == 11:
        first = (f"This height falls one inch short of {feet + 1} feet. "
                 f"Count back one inch from {(feet + 1) * 12} inches to get {total} inches.")
    elif inches == 6:
        first = (f"Six inches make half a foot. Add those 6 inches to "
                 f"{feet} × 12 = {feet * 12} inches for a total of {total} inches.")
    else:
        first = (f"Convert {feet} feet to {feet * 12} inches, then add "
                 f"{inches} {'inch' if inches == 1 else 'inches'} to get {total} inches.")
    return (f"<ol><li>{first}</li><li>Multiply {total} inches by 2.54 centimeters per inch.</li></ol>"
            f'<p class="feature">{total} × 2.54 = {_fmt(cm)} cm = {_fmt(cm / 100)} m</p>')


def _form_entry(cm):
    rounded = cm.to_integral_value(rounding=ROUND_HALF_UP)
    difference = (rounded - cm) * 10
    if not difference:
        return f"<p>Enter <strong>{rounded} cm</strong> even in a whole-number field. This measurement is already an exact number of centimeters.</p>"
    direction = "above" if difference > 0 else "below"
    if difference == 5:
        rule = f"{_fmt(cm)} cm is exactly halfway between {rounded - 1} and {rounded} cm. Rounding half up gives"
    else:
        rule = f"If the form accepts decimals, enter {_fmt(cm)} cm. Rounding to the nearest whole centimeter gives"
    return (f"<p>{rule} <strong>{rounded} cm</strong>, "
            f"{_fmt(abs(difference))} mm {direction} the measured height.</p>")


def _decimal_feet(feet, inches, total, cm):
    if not inches:
        return (f"<h2>How do I enter {feet} feet in two boxes?</h2>"
                f"<p>Enter {feet} for feet and 0 for inches. A single decimal-feet field takes "
                f"{feet}.0, while a field asking for total inches takes {total}.</p>")
    label = f"{feet}′{inches}″"
    # Preserve both digits in 5.10 or 5.11 so the ambiguous notation is explicit.
    typed = f"{feet}.{inches}"
    decimal = Decimal(typed)
    extra = (decimal - feet) * 12
    other_cm = decimal * 12 * CM_PER_INCH
    distance = other_cm - cm
    comparison = "taller" if distance > 0 else "shorter"
    as_feet = (Decimal(total) / 12).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
    approx = "" if as_feet * 12 == total else "about "
    return (f"<h2>Is {label} the same as {typed} feet?</h2>"
            f"<p>In {typed} feet, the decimal part represents {_fmt(extra)} inches. "
            f"That height is {_fmt(other_cm)} cm, or {_fmt(abs(distance))} cm {comparison} than {label}. "
            f"To enter {label} in decimal feet, divide {total} by 12 to get {approx}{_fmt(as_feet)} ft.</p>")


def _nearby(total):
    rows = []
    for n in range(max(MIN_INCHES, total - 2), min(MAX_INCHES, total + 2) + 1):
        feet, inches = divmod(n, 12)
        label = f"{feet}′{inches}″"
        if n == total:
            cell = f"<strong>{label}</strong>"
        else:
            slug = f"{feet}-{inches}" if inches else f"{feet}-feet"
            cell = f'<a href="/{slug}-in-cm">{label}</a>'
        rows.append(f'<tr><th scope="row">{cell}</th><td>{n}</td><td>{_fmt(n * CM_PER_INCH)}</td></tr>')
    return ('<h2>Nearby heights</h2><div class="table-wrap"><table aria-label="Nearby heights">'
            '<thead><tr><th scope="col">Height</th><th scope="col">Total inches</th>'
            '<th scope="col">Centimeters</th></tr></thead><tbody>'
            + "".join(rows) + "</tbody></table></div>")


def height_body(total: int) -> str:
    if not isinstance(total, int) or not MIN_INCHES <= total <= MAX_INCHES:
        raise ValueError("Height must be a whole number of inches from 36 to 96")
    feet, inches = divmod(total, 12)
    cm = total * CM_PER_INCH
    return (f'<p><a href="/height-converter#height={feet}ft{inches}in">Open this height in the converter</a></p>'
            + _nearby(total)
            + f"<h2>How to convert {feet}′{inches}″ to centimeters</h2>"
            + _steps(feet, inches, total, cm)
            + "<h2>Which number goes on a height form?</h2>"
            + _form_entry(cm)
            + _decimal_feet(feet, inches, total, cm)
            + f'<p><a href="/cm-to-feet-and-inches#cm={_fmt(cm)}">Convert {_fmt(cm)} cm back to feet and inches</a></p>'
            )
