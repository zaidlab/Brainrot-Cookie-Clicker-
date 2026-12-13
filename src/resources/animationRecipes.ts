export class SpringScalar {
  value: number;
  velocity = 0;

  constructor(
    initialValue: number,
    private readonly stiffness: number,
    private readonly damping: number,
  ) {
    this.value = initialValue;
  }

  impulse(amount: number): void {
    this.velocity += amount;
  }

  step(target: number, dt: number): number {
    const force = (target - this.value) * this.stiffness;
    const drag = -this.velocity * this.damping;
    this.velocity += (force + drag) * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}
