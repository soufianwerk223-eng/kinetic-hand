// Negeer een losse meting. Bij kort wegvallen blijft de laatste houding staan.
export class HandInBeeld {
  constructor() {
    this.reset();
  }

  reset() {
    this.aantalBeelden = 0;
    this.laatsteMeting = null;
  }

  update(gevonden, nu) {
    if (gevonden) {
      if (this.laatsteMeting !== null && nu - this.laatsteMeting > 280) {
        this.aantalBeelden = 0;
        this.laatsteMeting = null;
      }

      this.aantalBeelden++;
      if (this.aantalBeelden >= 2 || this.laatsteMeting !== null) {
        this.laatsteMeting = nu;
        return "gevonden";
      }
    } else {
      this.aantalBeelden = 0;
    }

    if (this.laatsteMeting !== null && nu - this.laatsteMeting <= 280) return "wachten";
    this.laatsteMeting = null;
    return "zoeken";
  }
}

function beweeg(van, naar, tijd, direct) {
  if (direct) return naar;

  const verschil = naar - van;
  // Snelle bewegingen volgen vlot. Kleine verschillen bewegen rustiger mee.
  const duur = Math.abs(verschil) > 0.22 ? 32 : 85;
  const stap = 1 - Math.exp(-tijd / duur);
  return van + verschil * stap;
}

export function maakBewegingVloeiend(hand, doel, tijd, direct = false) {
  hand.roll = beweeg(hand.roll, doel.roll, tijd, direct);
  hand.pitch = beweeg(hand.pitch, doel.pitch, tijd, direct);
  hand.yaw = beweeg(hand.yaw, doel.yaw, tijd, direct);

  for (let vinger = 0; vinger < hand.fingers.length; vinger++) {
    for (let gewricht = 0; gewricht < 3; gewricht++) {
      const van = hand.fingers[vinger][gewricht];
      const naar = doel.fingers[vinger][gewricht];
      hand.fingers[vinger][gewricht] = beweeg(van, naar, tijd, direct);
    }
  }
}
