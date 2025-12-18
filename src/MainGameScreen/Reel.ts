import { Container, Sprite, Texture } from 'pixi.js';
import gsap from 'gsap';

export class Reel {
  public container: Container;
  private sprites: Sprite[] = [];
  private symbolW: number;
  private symbolH: number;
  private wrapHeight: number;
  private _position = 0;
  private spinning = false;

  constructor(textures: Texture[], symbolW: number, symbolH: number) {
    this.symbolW = symbolW;
    this.symbolH = symbolH;

    this.container = new Container();
    this.container.sortableChildren = false;

    textures.forEach((tx, i) => {
      const spr = new Sprite(tx);
      spr.x = 0;
      spr.y = i * this.symbolH;
      spr.width = this.symbolW;
      spr.height = this.symbolH;
      this.container.addChild(spr);
      this.sprites.push(spr);
    });

    this.wrapHeight = this.sprites.length * this.symbolH;
    this._position = 0;
    this.updateY();
  }

  get symbolCount() {
    return this.sprites.length;
  }
  get currentIndex() {
    return (
      ((Math.floor(this._position / this.symbolH) % this.symbolCount) +
        this.symbolCount) %
      this.symbolCount
    );
  }

  private updateY() {
    const pos =
      ((this._position % this.wrapHeight) + this.wrapHeight) % this.wrapHeight;

    for (let i = 0; i < this.sprites.length; i++) {
      const spr = this.sprites[i];
      let y = i * this.symbolH - pos;

      if (y < -this.symbolH) {
        y += this.wrapHeight;
      }

      spr.y = y;
    }
  }

  spinTo(
    targetIndex: number,
    rounds = 4,
    spinDuration = 2,
    stopDuration = 1.2,
  ): Promise<void> {
    if (this.spinning) return Promise.resolve();
    this.spinning = true;

    const targetPos = targetIndex * this.symbolH;
    const posMod =
      ((this._position % this.wrapHeight) + this.wrapHeight) % this.wrapHeight;
    const deltaToTarget =
      (targetPos - posMod + this.wrapHeight) % this.wrapHeight;

    const fullSpinDelta = rounds * this.wrapHeight;
    const totalDelta = fullSpinDelta + deltaToTarget;

    const state = { p: this._position };

    return new Promise((resolve) => {
      const tl = gsap.timeline({
        onComplete: () => {
          this._position = targetPos;
          this.updateY();
          this.spinning = false;
          resolve();
        },
      });

      tl.to(state, {
        p: this._position + fullSpinDelta,
        duration: spinDuration,
        ease: 'linear',
        onUpdate: () => {
          this._position = state.p;
          this.updateY();
        },
      });

      tl.to(state, {
        p: this._position + totalDelta,
        duration: stopDuration,
        ease: 'power2.out',
        onUpdate: () => {
          this._position = state.p;
          this.updateY();
        },
      });
    });
  }
}
