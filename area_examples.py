"""Selected area lookups for homes, materials, land and maps.

Values are input amounts in the first unit of each ordered pair. Keep the
decimal strings stable because they also identify the corresponding URLs.
"""

VALUES = {
    ('ft2', 'm2'): ('1', '10', '100', '150', '180', '200', '300', '400', '500', '600', '800', '1000', '1200', '1500', '2000', '2500'),
    ('m2', 'ft2'): ('1', '5', '10', '15', '20', '25', '30', '40', '50', '60', '70', '80', '100', '120', '150', '200'),
    ('ac', 'ft2'): ('0.1', '0.125', '0.2', '0.25', '0.33', '0.5', '0.75', '1', '1.5', '2', '2.5', '3', '5', '10', '20', '40'),
    ('ft2', 'ac'): ('1', '1000', '2500', '4356', '5000', '6000', '7500', '9000', '10000', '10890', '15000', '20000', '21780', '43560', '50000', '100000'),
    ('ha', 'ac'): ('0.1', '0.25', '0.5', '1', '1.5', '2', '2.5', '3', '4', '5', '8', '10', '20', '50', '100', '1000'),
    ('ac', 'ha'): ('0.25', '0.5', '1', '2', '2.5', '5', '10', '20', '38', '40', '50', '80', '100', '160', '640', '1000'),
    ('m2', 'ac'): ('1', '100', '250', '500', '600', '800', '1000', '1200', '1500', '2000', '2500', '4000', '5000', '10000', '20000', '100000'),
    ('ac', 'm2'): ('0.1', '0.125', '0.2', '0.25', '0.5', '0.75', '1', '1.5', '2', '2.5', '3', '4', '5', '10', '20', '100'),
    ('ha', 'm2'): ('0.01', '0.05', '0.1', '0.25', '0.5', '0.75', '1', '1.5', '2', '2.5', '3', '5', '10', '20', '50', '100'),
    ('m2', 'ha'): ('1', '100', '500', '1000', '2000', '2500', '4000', '5000', '6000', '7500', '10000', '20000', '25000', '50000', '100000', '1000000'),
    ('mi2', 'ac'): ('0.01', '0.1', '0.125', '0.25', '0.5', '0.75', '1', '1.5', '2', '3', '4', '5', '10', '36', '50', '100'),
    ('ac', 'mi2'): ('1', '5', '10', '20', '40', '80', '100', '160', '320', '500', '640', '1000', '1280', '5000', '10000', '100000'),
    ('km2', 'mi2'): ('0.1', '0.5', '1', '2', '5', '10', '20', '25', '50', '100', '200', '500', '1000', '5000', '10000', '100000'),
    ('mi2', 'km2'): ('0.1', '0.25', '0.5', '1', '2', '3', '5', '6', '10', '25', '50', '100', '500', '1000', '10000', '100000'),
    ('yd2', 'ft2'): ('1', '2', '3', '4', '5', '6', '9', '10', '12', '15', '20', '25', '30', '50', '100', '1000'),
    ('ft2', 'yd2'): ('1', '9', '18', '27', '36', '54', '90', '100', '144', '180', '200', '216', '300', '500', '900', '1000'),
    ('in2', 'cm2'): ('0.25', '0.5', '1', '2', '3', '4', '5', '6', '10', '12', '16', '24', '36', '80', '100', '144'),
    ('cm2', 'in2'): ('1', '2', '5', '10', '20', '25', '30', '50', '64', '100', '150', '200', '250', '500', '1000', '10000'),
    ('cm2', 'm2'): ('1', '10', '25', '50', '100', '200', '400', '500', '900', '1000', '1600', '2500', '3600', '5000', '10000', '100000'),
    ('m2', 'cm2'): ('0.0001', '0.001', '0.01', '0.04', '0.09', '0.1', '0.25', '0.5', '0.75', '1', '1.2', '1.5', '2', '5', '10', '100'),
    ('in2', 'ft2'): ('1', '12', '24', '36', '48', '64', '72', '96', '100', '120', '144', '200', '288', '432', '576', '1000'),
    ('ft2', 'in2'): ('0.25', '0.5', '1', '1.5', '2', '2.5', '3', '4', '5', '6', '8', '9', '10', '12', '16', '100'),
    ('km2', 'ha'): ('0.001', '0.01', '0.05', '0.1', '0.25', '0.5', '0.75', '1', '1.5', '2', '3.5', '5', '10', '50', '100', '1000'),
    ('ha', 'km2'): ('1', '2', '5', '10', '20', '25', '50', '75', '100', '120', '200', '250', '500', '1000', '10000', '100000'),
    ('m2', 'yd2'): ('1', '2', '3', '4', '5', '6', '8', '10', '12', '15', '20', '25', '30', '40', '50', '100'),
    ('yd2', 'm2'): ('1', '2', '3', '4', '5', '6', '8', '10', '12', '15', '20', '25', '30', '50', '100', '1000'),
}

ADVICE = {
    ('ft2', 'm2'): (
        'Count flooring cartons',
        'A 12 ft by 15 ft room covers 180 ft², or about 16.72 m². At 2 m² per carton, eight cartons leave part of the floor bare. Nine cover the measured area before any allowance for cuts.',
    ),
    ('m2', 'ft2'): (
        'Compare indoor floor space',
        'If a 60 m² listing includes a 6 m² balcony, subtract the balcony first. The 54 m² indoors is about 581 ft². Using the full listing would give about 646 ft².',
    ),
    ('ac', 'ft2'): (
        'Allow for a building footprint',
        'Half an acre contains 21,780 ft². A house covering 2,200 ft² of ground leaves 19,580 ft² before you subtract the driveway and paths. A second story adds indoor space without using more ground.',
    ),
    ('ft2', 'ac'): (
        'Read a rectangular lot plan',
        'A lot measuring 75 ft across and 120 ft deep has 9,000 ft² of land. That is about 0.207 acre. A full quarter acre would require another 1,890 ft².',
    ),
    ('ha', 'ac'): (
        'Combine neighboring fields',
        'A 3 ha field beside a 5 ha field gives a grower 8 ha, or about 19.77 acres. Adding the hectares first avoids rounding each field separately.',
    ),
    ('ac', 'ha'): (
        'Report the planted area',
        'A 40-acre farm includes a 2-acre pond. If every remaining acre is planted, enter 38 acres for the crop area. That works out to about 15.38 ha.',
    ),
    ('m2', 'ac'): (
        'Check a half-acre description',
        'A 2,000 m² plot measures about 0.4942 acre. A half acre is about 2,023.43 m², so the plot falls roughly 23.43 m² short even though both round to 0.5 acre at one decimal place.',
    ),
    ('ac', 'm2'): (
        'Fit a garden into a quarter acre',
        'A quarter acre covers about 1,011.71 m². Ten garden beds of 100 m² each would use 1,000 m², leaving only about 11.71 m² for all the paths and borders.',
    ),
    ('ha', 'm2'): (
        'Sketch a field to scale',
        'A 2.5 ha field covers 25,000 m². If it is rectangular and 200 m long, dividing 25,000 by 200 gives a width of 125 m. A different length would give a different width.',
    ),
    ('m2', 'ha'): (
        'Total the covered growing space',
        'Each 20 m by 60 m greenhouse covers 1,200 m². Five identical greenhouses cover 6,000 m², or 0.6 ha. The service lanes between buildings are outside that total.',
    ),
    ('mi2', 'ac'): (
        'Estimate a strip of land',
        'A straight corridor 1.5 miles long and half a mile wide covers 0.75 mi². At 640 acres per square mile, its footprint is 480 acres.',
    ),
    ('ac', 'mi2'): (
        'Draw a square parcel on a map',
        'A 160-acre parcel covers 0.25 mi². If the parcel is square, each side runs half a mile. A square only a quarter mile on each side would cover 40 acres.',
    ),
    ('km2', 'mi2'): (
        'Translate a map grid',
        'A grid with five 1 km squares across and five down covers 25 km², or about 9.65 mi². If the park boundary cuts through a square, count just the part inside the park.',
    ),
    ('mi2', 'km2'): (
        'Compare lake surface areas',
        'A lake measured at 6 mi² covers about 15.54 km². To compare that figure with an older shoreline map, check whether both maps count islands as land and use similar water levels.',
    ),
    ('yd2', 'ft2'): (
        'Find the length of a carpet roll',
        'A 20 yd² carpet order gives 180 ft² of material. On a roll 12 ft wide that amounts to 15 linear feet. Check the room dimensions to see where seams or offcuts will fall.',
    ),
    ('ft2', 'yd2'): (
        'Match a patio to a paving quote',
        'An 18 ft by 12 ft patio covers 216 ft². Divide by nine to get 24 yd², the quantity to use when comparing prices per square yard. You can check it by multiplying 6 yd by 4 yd.',
    ),
    ('in2', 'cm2'): (
        'Compare print coverage',
        'An 8 by 10 inch photo has 80 in² of image area. Its metric sides are 20.32 cm and 25.4 cm, which multiply to 516.128 cm². Both sides contribute a factor of 2.54.',
    ),
    ('cm2', 'in2'): (
        'Compare two postcard sizes',
        'A 10 cm by 15 cm card covers 150 cm², or about 23.25 in². A 4 by 6 inch card covers 24 in². Check the side lengths as well if the card needs to fit a sleeve.',
    ),
    ('cm2', 'm2'): (
        'Read tile coverage by the box',
        'One 30 cm square tile covers 900 cm², or 0.09 m². Twelve tiles cover 1.08 m² of surface before you allow for grout joints and cuts.',
    ),
    ('m2', 'cm2'): (
        'Plan a label sheet',
        'A 1.2 m² sheet provides 12,000 cm². At 300 cm² per label, the area allows at most 40 labels. Sheet width, margins and gaps can reduce the number that actually fit.',
    ),
    ('in2', 'ft2'): (
        'Add up sign faces',
        'An 18 by 24 inch sign has 432 in² on one face, equal to 3 ft². Printing on both faces takes 6 ft² of artwork while the panel itself still covers 3 ft².',
    ),
    ('ft2', 'in2'): (
        'Lay out a backsplash strip',
        'A strip covering 2.5 ft² has 360 in² of surface. A 6 by 6 inch tile covers 36 in², so ten whole tiles can form a 6 by 60 inch row before spacing.',
    ),
    ('km2', 'ha'): (
        'Divide a reserve into survey zones',
        'A 3.5 km² reserve covers 350 ha. Five teams assigned equal areas would each survey 70 ha. A map grid with 100 m sides gives each team 70 full grid cells of area.',
    ),
    ('ha', 'km2'): (
        'Combine mapped woodland parcels',
        'Two nonoverlapping woodland parcels of 45 ha and 75 ha cover 120 ha together. Dividing by 100 gives 1.2 km², a convenient figure for a regional map.',
    ),
    ('m2', 'yd2'): (
        'Order turf by the square yard',
        'A 4 m by 5 m lawn needs 20 m² of turf, or about 23.92 yd². If the supplier sells whole square yards, order at least 24 yd² before allowing for trimming.',
    ),
    ('yd2', 'm2'): (
        'Check how much fabric a roll covers',
        'A roll 2 yards wide and 15 yards long provides 30 yd², or about 25.08 m². If the supplier lists only the roll length, obtain the width before comparing coverage.',
    ),
}
