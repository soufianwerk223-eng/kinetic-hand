const wegvalTijd = 280;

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
    const wasInBeeld = this.laatsteMeting !== null && nu - this.laatsteMeting <= wegvalTijd;
    if (!wasInBeeld && this.laatsteMeting !== null) this.reset();

    if (!gevonden) {
      this.aantalBeelden = 0;
      return wasInBeeld ? "wachten" : "zoeken";
    }

    // Wacht op twee metingen, zo telt een losse melding niet mee
    this.aantalBeelden++;
    if (!wasInBeeld && this.aantalBeelden < 2) return "zoeken";

    this.laatsteMeting = nu;
    return "gevonden";
  }
}
