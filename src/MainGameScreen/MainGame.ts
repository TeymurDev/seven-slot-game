import {
  Application,
  Container,
  Graphics,
  Text,
  Texture,
  Assets,
  Sprite,
} from 'pixi.js';
import gsap from 'gsap';
import { Reel } from './Reel';
import { PreloadScreen } from '../PreloadScreen/PreloadScreen';

type SymbolDef = { name: string; color: number };

export class MainGame {
  private app: Application;
  private root: Container;
  private reels: Reel[] = [];
  private spinButton!: Graphics;
  private soundButton!: Graphics;
  private spinning = false;
  private frameSprite?: Sprite;
  private preloadScreen?: PreloadScreen;

  private REEL_COUNT = 3;
  private SYMBOL_W = 160;
  private SYMBOL_H = 160;
  private GAP_X = 12;

  private symbols: SymbolDef[] = [
    { name: 'CHERRY', color: 0xff4d6d },
    { name: 'LEMON', color: 0xffe066 },
    { name: 'BAR', color: 0x94d2bd },
    { name: 'SEVEN', color: 0x9b5de5 },
    { name: 'BELL', color: 0xffa07a },
  ];

  private winAudio = new Audio('/assets/win.mp3');
  private bgAudio = new Audio('/assets/casino-funk.mp3');
  private soundEnabled = true;

  constructor(app: Application) {
    this.app = app;
    this.root = new Container();
    this.app.stage.addChild(this.root);

    this.bgAudio.loop = true;
    this.bgAudio.volume = 0.5;
  }

  async init(useAssets = false): Promise<void> {
    this.preloadScreen = new PreloadScreen(
      this.app.renderer.width,
      this.app.renderer.height,
    );
    this.app.stage.addChild(this.preloadScreen.container);

    for (let p = 0; p <= 100; p += 20) {
      this.preloadScreen.setProgress(p);
      await new Promise((res) => setTimeout(res, 100));
    }

    this.preloadScreen.destroy();
    this.app.stage.removeChild(this.preloadScreen.container);

    const textures = useAssets
      ? await this.loadTexturesFromAssets()
      : this.createGeneratedTextures();

    this.setupReels(textures);
    await this.addReelsFrame();
    this.createSpinButton();
    this.createSoundButton();
    this.bindKeyboard();

    this.playBackgroundMusic();
  }

  private setupReels(textures: Texture[]) {
    this.reels.forEach((r) => r.container.destroy({ children: true }));
    this.reels = [];

    const totalW =
      this.REEL_COUNT * this.SYMBOL_W + (this.REEL_COUNT - 1) * this.GAP_X;
    const startX = (this.app.renderer.width - totalW) / 2;
    const startY = (this.app.renderer.height - this.SYMBOL_H) / 2;

    for (let i = 0; i < this.REEL_COUNT; i++) {
      const reel = new Reel(textures, this.SYMBOL_W, this.SYMBOL_H);
      reel.container.x = startX + i * (this.SYMBOL_W + this.GAP_X);
      reel.container.y = startY;

      const mask = new Graphics();
      mask.beginFill(0xffffff, 1);
      mask.drawRect(
        reel.container.x,
        reel.container.y,
        this.SYMBOL_W,
        this.SYMBOL_H,
      );
      mask.endFill();
      mask.alpha = 0;
      this.root.addChild(mask);
      reel.container.mask = mask;

      this.root.addChild(reel.container);
      this.reels.push(reel);
    }
  }

  private async addReelsFrame() {
    const frameTex = await Assets.load('/assets/reels_frame.png');
    const frame = new Sprite(frameTex as Texture);

    const totalW =
      this.REEL_COUNT * this.SYMBOL_W + (this.REEL_COUNT - 1) * this.GAP_X;
    const totalH = this.SYMBOL_H;

    frame.width = totalW + 250;
    frame.height = totalH + 250;
    frame.x = (this.app.renderer.width - frame.width) / 2 + 60;
    frame.y = (this.app.renderer.height - frame.height) / 2 - 50;

    this.root.addChildAt(frame, 0);
    this.frameSprite = frame;
  }

  private createSpinButton() {
    const w = 200;
    const h = 52;
    const btn = new Graphics();
    btn.beginFill(0x2dd4bf);
    btn.drawRoundedRect(0, 0, w, h, 12);
    btn.endFill();
    btn.lineStyle(3, 0x134e4a);

    const label = new Text('SPIN', {
      fontSize: 24,
      fill: 0x052e2b,
      fontWeight: '700',
    });
    label.x = (w - label.width) / 2;
    label.y = (h - label.height) / 2;
    btn.addChild(label);

    btn.x = (this.app.renderer.width - w) / 2;
    const baseY =
      this.reels[0]?.container.y ??
      (this.app.renderer.height - this.SYMBOL_H) / 2;
    btn.y = baseY + this.SYMBOL_H + 24 + 50;

    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    const down = () => btn.scale.set(0.98);
    const up = () => btn.scale.set(1);

    btn.on('pointerdown', () => {
      down();
      this.spin();
    });
    btn.on('pointerup', up).on('pointerupoutside', up).on('pointerout', up);

    this.root.addChild(btn);
    this.spinButton = btn;
  }

  private createSoundButton() {
    const w = 180;
    const h = 44;
    const btn = new Graphics();
    btn.beginFill(0xfbbf24);
    btn.drawRoundedRect(0, 0, w, h, 10);
    btn.endFill();
    btn.lineStyle(2, 0x92400e);

    const label = new Text(this.soundEnabled ? '🔊 SOUND ON' : '🔇 SOUND OFF', {
      fontSize: 18,
      fill: 0x1f2937,
      fontWeight: '600',
    });
    label.x = (w - label.width) / 2;
    label.y = (h - label.height) / 2;
    btn.addChild(label);

    btn.x = 20;
    btn.y = 20;
    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    btn.on('pointerdown', () => this.toggleSound());

    this.root.addChild(btn);
    this.soundButton = btn;
  }

  private toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    this.bgAudio.muted = !this.soundEnabled;
    this.winAudio.muted = !this.soundEnabled;

    (this.soundButton.children[0] as Text).text = this.soundEnabled
      ? '🔊 SOUND ON'
      : '🔇 SOUND OFF';
  }

  private bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.spin();
      }
    });
  }

  private async mockSpinRequest(): Promise<{ result: number[] }> {
    await new Promise((res) => setTimeout(res, 400));
    const result = this.reels.map((reel) =>
      Math.floor(Math.random() * reel.symbolCount),
    );
    return { result };
  }

  async spin() {
    if (this.spinning) return;
    this.spinning = true;

    gsap.to(this.spinButton, { alpha: 0.6, duration: 0.1 });

    const { result } = await this.mockSpinRequest();

    const jobs: Promise<void>[] = [];
    for (let i = 0; i < this.reels.length; i++) {
      const reel = this.reels[i];
      const target = result[i];
      const rounds = 2 + i;
      const duration = 0.9 + i * 0.15;
      jobs.push(reel.spinTo(target, rounds, duration));
    }

    await Promise.all(jobs);
    gsap.to(this.spinButton, { alpha: 1, duration: 0.1 });
    this.spinning = false;

    const isWin = result.every((v) => v === result[0]);
    if (isWin) this.playWin();

    console.log('Result indices:', result);
  }

  private playWin() {
    if (this.soundEnabled) {
      this.winAudio.currentTime = 0;
      this.winAudio.play();
    }

    if (!this.frameSprite) return;

    const originalScaleX = this.frameSprite.scale?.x ?? 1;
    const originalScaleY = this.frameSprite.scale?.y ?? 1;
    const originalX = this.frameSprite.x ?? 0;
    const originalY = this.frameSprite.y ?? 0;

    gsap.fromTo(
      this.frameSprite,
      { alpha: 1, scale: 1 },
      {
        alpha: 1,
        scale: 1.12,
        yoyo: true,
        repeat: 3,
        duration: 0.18,
        ease: 'power1.inOut',
        onComplete: () => {
          this.frameSprite?.scale.set(originalScaleX, originalScaleY);
          this.frameSprite!.x = originalX;
          this.frameSprite!.y = originalY;
        },
      },
    );
  }

  private playBackgroundMusic() {
    if (!this.soundEnabled) return;
    this.bgAudio.play().catch(() => {
      console.log('Background music blocked until user interacts');
      const resume = () => {
        if (this.soundEnabled) this.bgAudio.play();
        window.removeEventListener('pointerdown', resume);
        window.removeEventListener('keydown', resume);
      };
      window.addEventListener('pointerdown', resume);
      window.addEventListener('keydown', resume);
    });
  }

  private createGeneratedTextures(): Texture[] {
    const textures: Texture[] = [];
    for (const sym of this.symbols) {
      const g = new Graphics();
      g.beginFill(sym.color);
      g.drawRoundedRect(0, 0, this.SYMBOL_W, this.SYMBOL_H, 20);
      g.endFill();
      g.lineStyle(6, 0xffffff, 0.85);

      const t = new Text(sym.name, {
        fontFamily: 'Arial',
        fontSize: 22,
        fontWeight: '800',
        fill: 0x0a0a0a,
      });
      t.anchor.set(0.5);
      t.x = this.SYMBOL_W / 2;
      t.y = this.SYMBOL_H / 2;
      g.addChild(t);

      textures.push(this.app.renderer.generateTexture(g));
      g.destroy(true);
    }
    return textures;
  }

  private async loadTexturesFromAssets(): Promise<Texture[]> {
    const bundle = {
      cherry: './assets/cherry.png',
      lemon: '/assets/lemon.png',
      bar: '/assets/bar.png',
      seven: '/assets/seven.png',
      bell: '/assets/bell.png',
    } as const;

    Assets.addBundle('symbols', bundle);
    const res = await Assets.loadBundle('symbols');

    return [
      res['cherry'] as Texture,
      res['lemon'] as Texture,
      res['bar'] as Texture,
      res['seven'] as Texture,
      res['bell'] as Texture,
    ];
  }
}
