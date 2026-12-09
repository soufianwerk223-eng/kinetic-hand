// Negeer een losse meting
// Bij kort wegvallen blijft de laatste houding staan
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

