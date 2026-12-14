
import './styles/global.css';
import { Game } from './core/Game';
import { showStartupFailure } from './interfaces/navigation/StartupFailure';

async function start(): Promise<void> {
    const container = document.getElementById('app');
    if (!container) throw new Error('Game container not found.');
    const game = new Game(container);
    await game.initialize();
}

void start().catch(error => {
    console.error('Game initialization failed:', error);
    showStartupFailure();
});
