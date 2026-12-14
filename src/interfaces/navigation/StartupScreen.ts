import '../../styles/rooms/responsive.css';
import type { InputManager } from '../../managers/InputManager';
import { GameConfig } from '../../config/GameConfig';

export class StartupScreen {
    public static show(
        onStart: () => Promise<void>,
        input: InputManager
    ): Promise<void> {
        return new Promise<void>((resolve) => {

            const overlay =
                document.createElement('div');
            overlay.className = 'startup-screen';
            const activate = document.createElement('button');
            activate.type = 'button';
            activate.className = 'startup-activate';
            activate.setAttribute('aria-describedby', 'startup-effects-warning');

            // Universe title.

            const title =
                document.createElement('span');

            title.className = 'startup-title';
            title.textContent = "zagan's universe";

            // Activation prompt.

            const prompt =
                document.createElement('span');

            prompt.className = 'startup-prompt';
            const touch = window.matchMedia('(any-pointer: coarse)').matches;
            prompt.textContent = touch ? 'tap anywhere to play' : 'click anywhere to play';

            // Headphone recommendation.

            const recommendation =
                document.createElement('span');

            recommendation.className =
                'startup-recommendation';

            recommendation.textContent =
                'headphones recommended';
            recommendation.style.textAlign = 'center';
            const support = document.createElement('span');
            support.style.display = 'block';
            support.textContent = 'controller supported';
            recommendation.append(support);

            // Version number.

            const version =
                document.createElement('span');

            version.className = 'startup-version';
            version.textContent = `version ${GameConfig.version}`;

            activate.append(
                title,
                prompt,
                recommendation,
                version
            );

            const portfolio = document.createElement('a');
            portfolio.id = 'text-portfolio-link';
            portfolio.href = `${import.meta.env.BASE_URL}portfolio/index.html`;
            portfolio.textContent = 'View text portfolio';
            const warning = document.createElement('p');
            warning.id = 'startup-effects-warning';
            warning.textContent = 'Contains flashing and glitch effects. Shaders can be disabled in the pause menu.';
            overlay.append(activate, portfolio, warning);
            document.body.appendChild(overlay);

            let starting = false;
            let frame = 0;
            const poll = () => {
                input.update();
                if (input.activeDevice === 'controller') {
                    const label = input.controllerFamily === 'playstation' ? 'cross' : input.controllerFamily === 'xbox' ? 'A' : 'confirm';
                    prompt.textContent = `press ${label} to play`;
                    if (input.justPressed('interact')) activate.click();
                } else {
                    prompt.textContent = touch ? 'tap anywhere to play' : 'click anywhere to play';
                }
                if (!starting) frame = requestAnimationFrame(poll);
            };
            frame = requestAnimationFrame(poll);

            activate.addEventListener('click', async () => {
                if (starting) {
                    return;
                }

                starting = true;
                cancelAnimationFrame(frame);

                activate.disabled = true;
                overlay.inert = true;

                try {
                    // Unlock browser audio.

                    await onStart();


                    resolve();

                } catch (error) {
                    console.error(
                        'Startup failed:',
                        error
                    );

                    starting = false;
                    frame = requestAnimationFrame(poll);

                    activate.disabled = false;
                    overlay.inert = false;
                    activate.focus({ preventScroll: true });

                    prompt.textContent =
                        touch ? 'tap anywhere to try again' : 'click anywhere to try again';
                }
            });

            activate.focus({
                preventScroll: true,
            });
        });
    }
}
