// =====================================================================
//  Handyhalter für Bohrhammer (Bosch GBH o. ä.) – Klemmring am Spannhals
//  Zur App "Schrägbohrung", Montageart A: Handy hochkant, Display zum
//  Benutzer, Rückseite zur Wand. Der Ring sitzt koaxial auf dem Spannhals
//  (dort, wo auch der Zusatzhandgriff klemmt) -> Handy steht automatisch
//  rechtwinklig zur Bohrachse.
//
//  Druck: flach liegend wie modelliert (Handyrückwand auf dem Druckbett),
//  PETG, 4 Wände, 30–40 % Gyroid, keine Stützen nötig.
//  Schraube: M5 × 30 + M5-Mutter (Mutter in die Sechskant-Tasche).
//  In OpenSCAD: Fenster → Customizer, Maße anpassen, F6, F7 (STL).
// =====================================================================

/* [Bohrmaschine – BITTE MESSEN] */
// Durchmesser Spannhals (Schieblehre!)
hals_d = 50;
// Spiel am Ring (Durchmesser-Zugabe pro Seite)
spiel = 0.3;
// Dicke einer Gummi-/TPU-Einlage im Ring (0 = ohne)
daempfung = 1.5;
// Breite des Rings entlang der Bohrachse (freie Länge am Spannhals!)
ring_breite = 16;
// Abstand Bohrachse -> Unterkante Handy (Gehäuseoberkante über Achse + ca. 10 mm Luft)
achse_bis_handy = 85;

/* [Handy inkl. Hülle] */
handy_breite = 77;
handy_hoehe = 152;
handy_dicke = 11;
// Höhe der seitlichen Wangen ab Unterkante (Tasten freilassen!)
wangen_hoehe = 50;
// Breite der Aussparung für Ladebuchse/Lautsprecher unten
lade_aussparung = 34;

/* [Konstruktion] */
ring_wand = 6;
schlitz = 3;
ohr_laenge = 13;
ohr_hoehe = 15;
schraube_d = 5.5;
mutter_sw = 8.3;
mutter_tiefe = 4.5;
kopf_d = 9.8;
kopf_tiefe = 3.5;
arm_breite = 22;
rueckwand = 3.2;
wand = 2.6;
lippe = 3;          // wie weit die Lippen übers Display greifen
lippe_dicke = 2.2;
luft = 0.6;         // Spiel um das Handy

$fn = 120;

// ---------------------------------------------------------------------
ri = hals_d / 2 + spiel + daempfung;
ro = ri + ring_wand;
W  = handy_breite + 2 * luft;
T  = handy_dicke + luft;
Y0 = achse_bis_handy;                 // Unterkante Handy (y)
top_z = rueckwand + T;                // Displayebene
back_h = handy_hoehe * 0.8;           // Höhe Rückwand

module ring() {
  yb = -ro - ohr_hoehe / 2 + 2.5;     // Höhe der Klemmschraube
  ex = schlitz / 2 + ohr_laenge;      // halbe Ohrenbreite
  difference() {
    union() {
      cylinder(r = ro, h = ring_breite);
      hull() {
        translate([-ex, yb - ohr_hoehe / 2, 0]) cube([2 * ex, ohr_hoehe, ring_breite]);
        translate([-ex + 3, -ri - 2, 0]) cube([2 * ex - 6, 1, ring_breite]);
      }
    }
    translate([0, 0, -1]) cylinder(r = ri, h = ring_breite + 2);
    // Schlitz
    translate([-schlitz / 2, yb - ohr_hoehe, -1]) cube([schlitz, ohr_hoehe + (ro - ri) + 10, ring_breite + 2]);
    // Schraube (entlang X)
    translate([0, yb, ring_breite / 2]) rotate([0, 90, 0]) cylinder(d = schraube_d, h = 2 * ex + 2, center = true);
    // Sechskant-Mutter rechts
    translate([ex - mutter_tiefe, yb, ring_breite / 2]) rotate([0, 90, 0])
      rotate([0, 0, 30]) cylinder(d = mutter_sw / cos(30), h = mutter_tiefe + 1, $fn = 6);
    // Kopfsenkung links
    translate([-ex - 1, yb, ring_breite / 2]) rotate([0, 90, 0]) cylinder(d = kopf_d, h = kopf_tiefe + 1);
  }
}

module arm() {
  y1 = ro - 3;
  y2 = Y0 - wand + 0.01;
  hull() {
    translate([-arm_breite / 2, y1, 0]) cube([arm_breite, 1, ring_breite]);
    translate([-arm_breite / 2, y2 - 18, 0]) cube([arm_breite, 1, ring_breite]);
  }
  // Verbreiterung zur Schale (Stabilität gegen Verdrehen)
  hull() {
    translate([-arm_breite / 2, y2 - 22, 0]) cube([arm_breite, 1, ring_breite]);
    translate([-W / 2 + 6, y2 - 1, 0]) cube([W - 12, 1, top_z]);
  }
}

// Lippe mit 45°-Fase unten (druckbar ohne Stützen)
module lippe_x(x0, x1, yi, yo) {   // Lippe entlang x, ragt von yo nach yi
  hull() {
    translate([x0, min(yi, yo), top_z]) cube([x1 - x0, abs(yi - yo), lippe_dicke]);
    translate([x0, yo < yi ? yo : yo - 0.01, top_z - abs(yi - yo)]) cube([x1 - x0, 0.01, 0.01]);
  }
}
module lippe_y(y0, y1, xi, xo) {
  hull() {
    translate([min(xi, xo), y0, top_z]) cube([abs(xi - xo), y1 - y0, lippe_dicke]);
    translate([xo < xi ? xo : xo - 0.01, y0, top_z - abs(xi - xo)]) cube([0.01, y1 - y0, 0.01]);
  }
}

module schale() {
  xo = W / 2 + wand;
  difference() {
    union() {
      // Rückwand
      translate([-xo, Y0 - wand, 0]) cube([2 * xo, back_h + wand, rueckwand]);
      // Boden
      translate([-xo, Y0 - wand, 0]) cube([2 * xo, wand, top_z + lippe_dicke]);
      // Seitenwangen
      for (s = [-1, 1]) translate([s > 0 ? W / 2 : -xo, Y0 - wand, 0]) cube([wand, wangen_hoehe + wand, top_z + lippe_dicke]);
      // Lippen übers Display
      lippe_x(-W / 2, W / 2, Y0 + lippe, Y0);
      lippe_y(Y0, Y0 + wangen_hoehe, W / 2 - lippe, W / 2);
      lippe_y(Y0, Y0 + wangen_hoehe, -W / 2 + lippe, -W / 2);
    }
    // Aussparung Ladebuchse
    translate([-lade_aussparung / 2, Y0 - wand - 1, rueckwand]) cube([lade_aussparung, wand + lippe + 2, top_z]);
    // Kerben oben für Gummiband / Haargummi
    for (s = [-1, 1]) translate([s * xo - 3, Y0 + back_h - 14, -1]) cube([6, 5, rueckwand + 2]);
    // Gewichtsersparnis / Kamera-Durchblick in der Rückwand
    hull() for (y = [Y0 + 25, Y0 + back_h - 30]) translate([0, y, -1]) cylinder(d = W - 30, h = rueckwand + 2);
  }
}

union() { ring(); arm(); schale(); }
