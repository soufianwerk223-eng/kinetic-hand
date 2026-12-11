const wachttijdNaWegvallen = 280;
const beeldenVoorZicht = 2;

export class HandInBeeld {
  constructor() {
    this.reset();
  }

  reset() {
    this.aantalBeelden = 0;
    this.laatsteMeting = null;
  }

  update(gevonden, nu) {
    // Bij kort wegvallen blijft de vorige houding staan
    const hadMeting = this.laatsteMeting !== null;
    const wasInBeeld = hadMeting && nu - this.laatsteMeting <= wachttijdNaWegvallen;

    if (hadMeting && !wasInBeeld) {
      this.reset();
    }

    if (!gevonden) {
      this.aantalBeelden = 0;
      return wasInBeeld ? "wachten" : "zoeken";
    }

    // Een losse meting is niet genoeg
    this.aantalBeelden++;
    if (!wasInBeeld && this.aantalBeelden < beeldenVoorZicht) return "zoeken";

    this.laatsteMeting = nu;
    return "gevonden";
  }
}
