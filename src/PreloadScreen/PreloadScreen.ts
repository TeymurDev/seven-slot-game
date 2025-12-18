import { Container, Graphics, Text, TextStyle } from 'pixi.js';

export class PreloadScreen {
  public container: Container;
  private progressBar: Graphics;
  private progressText: Text;

  constructor(width: number, height: number) {
    this.container = new Container();

    const bg = new Graphics();
    bg.beginFill(0xffffff);
    bg.drawRect(0, 0, width, height);
    bg.endFill();
    this.container.addChild(bg);

    const barBg = new Graphics();
    barBg.beginFill(0x4a4e69);
    barBg.drawRect(width / 2 - 150, height / 2 - 20, 300, 40);
    barBg.endFill();
    this.container.addChild(barBg);

    this.progressBar = new Graphics();
    this.container.addChild(this.progressBar);

    this.progressText = new Text(
      'Loading... 0%',
      new TextStyle({
        fill: '#22223b',
        fontSize: 24,
        fontWeight: 'bold',
      }),
    );
    this.progressText.anchor.set(0.5);
    this.progressText.x = width / 2;
    this.progressText.y = height / 2 + 40;
    this.container.addChild(this.progressText);
  }

  setProgress(percent: number) {
    this.progressBar.clear();
    this.progressBar.beginFill(0x9a8c98);
    this.progressBar.drawRect(
      this.container.width / 2 - 145,
      this.container.height / 2 - 15,
      2.9 * percent,
      30,
    );
    this.progressBar.endFill();

    this.progressText.text = `Loading... ${Math.round(percent)}%`;
  }

  destroy() {
    this.container.destroy({ children: true });
  }
}
