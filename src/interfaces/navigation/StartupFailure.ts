/** Recovery UI independent of PixiJS and the global shader. */
export function showStartupFailure(): void {
    if (document.getElementById('startup-failure')) return;
    const panel = document.createElement('section');
    panel.id = 'startup-failure';
    panel.setAttribute('role', 'alert');
    panel.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#101019;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;box-sizing:border-box;text-align:center;font:16px Arial,sans-serif;overflow:auto';
    const title = document.createElement('h1');
    title.textContent = 'Unable to load Zagan’s Universe';
    const message = document.createElement('p');
    message.textContent = 'Try reloading the experience, or continue to the text portfolio.';
    const retry = document.createElement('button');
    retry.textContent = 'Reload experience';
    retry.style.cssText = 'padding:12px;color:white;background:#5140ff;border:1px solid white;cursor:pointer;font:inherit';
    retry.onclick = () => location.reload();
    const link = document.createElement('a');
    link.href = `${import.meta.env.BASE_URL}portfolio/index.html`;
    link.textContent = 'View text portfolio';
    link.style.color = '#c5bfff';
    panel.append(title, message, retry, link);
    document.body.append(panel);
    retry.focus();
}
