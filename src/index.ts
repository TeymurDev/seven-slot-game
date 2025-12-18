import { Application } from 'pixi.js';
import { MainGame } from './MainGameScreen/MainGame';

async function main() {
  const app = new Application();
  await app.init({
    background: '#ffffff',
    width: 850,
    height: 550,
    antialias: true,
  });
  document.getElementById('app')?.appendChild(app.canvas);

  const game = new MainGame(app);
  await game.init(true);

  (window as any).game = game;
}

main();
