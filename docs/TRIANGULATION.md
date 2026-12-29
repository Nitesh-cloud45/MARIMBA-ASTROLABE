# Star Triangulation

Each astrolabe node computes its target bearing using Math.atan2(starY - nodeY, starX - nodeX).
Rotating a ring reduces bearingErrorDeg until it snaps to 0 degrees and locks a glowing beam to its reference star (Polaris, Vega, Altair, Rigel, Deneb, Sirius, or Arcturus).

