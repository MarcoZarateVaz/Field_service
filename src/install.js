(() => {
  const dialog = document.getElementById('install-dialog');
  const title = document.getElementById('install-title');
  const description = document.getElementById('install-description');
  const steps = document.getElementById('install-steps');
  const actions = document.getElementById('install-actions');
  const confirm = document.getElementById('install-confirm');
  const status = document.getElementById('install-status');
  const close = document.getElementById('install-close');
  const secureHosting = window.isSecureContext && /^(http|https):$/.test(window.location.protocol);
  const appleMobile = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const macSafari = /Mac/i.test(navigator.platform) && /Version\/[\d.]+.*Safari\//.test(navigator.userAgent) && !appleMobile;
  const android = /Android/i.test(navigator.userAgent);
  let deferredPrompt;
  let installedInSession = false;
  let workerFailed = false;
  let prompting = false;
  let promptMessage = '';

  function isStandalone() {
    return installedInSession || navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  }

  function instructions() {
    if (isStandalone()) {
      return { title: 'Field Service App', description: 'Field Service is installed on this device.' };
    }
    if (!secureHosting) {
      return {
        description: 'Open the hosted Field Service page over HTTPS to install the app. This HTML copy works directly in a browser.'
      };
    }
    if (appleMobile) {
      return {
        description: 'Install Field Service from its HTTPS page in Safari on your iPhone or iPad.',
        steps: [
          'In Safari, tap Share. If the toolbar shows a More menu, open it first and select Share.',
          'Tap Add to Home Screen. If you do not see it, scroll down to Edit Actions and add it to the Share menu.',
          'Turn on Open as Web App if Safari shows that option, then tap Add.'
        ]
      };
    }
    if (macSafari) {
      return {
        description: 'Install Field Service from Safari on macOS Sonoma or later.',
        steps: ['Choose File, then Add to Dock.', 'Confirm the app name and click Add.']
      };
    }
    if (deferredPrompt || prompting) {
      return { description: 'Add Field Service to this device for quick access from your home screen or app launcher.' };
    }
    if (android) {
      return {
        description: 'Use Chrome or another browser that supports home screen apps.',
        steps: ['Open the browser menu.', 'Choose Install app or Add to Home screen, then follow the prompts.']
      };
    }
    return {
      description: 'Open the browser menu or look in the address bar for an option to install Field Service.'
    };
  }

  function render() {
    const instructionsForDevice = instructions();
    const stepsForDevice = instructionsForDevice.steps || [];
    title.textContent = instructionsForDevice.title || 'Install Field Service';
    description.textContent = instructionsForDevice.description;
    steps.replaceChildren(...stepsForDevice.map((instruction) => {
      const item = document.createElement('li');
      item.textContent = instruction;
      return item;
    }));
    steps.hidden = !stepsForDevice.length;

    const offline = navigator.onLine === false;
    actions.hidden = !secureHosting || isStandalone() || offline || (!deferredPrompt && !prompting);
    confirm.disabled = prompting;
    confirm.textContent = prompting ? 'Opening installation…' : 'Install App';
    const message = promptMessage || (secureHosting && offline
      ? 'You are offline. Connect to the internet and reopen Field Service to complete installation.'
      : workerFailed ? 'Offline setup is unavailable in this browser session. Open Field Service online before relying on offline access.' : '');
    status.hidden = !message;
    status.textContent = message;
  }

  async function requestInstall() {
    if (!deferredPrompt || prompting || navigator.onLine === false) return;
    const browserPrompt = deferredPrompt;
    deferredPrompt = null;
    prompting = true;
    promptMessage = '';
    render();
    try {
      const result = await browserPrompt.prompt();
      const choice = result?.outcome ? result : await browserPrompt.userChoice;
      if (choice?.outcome === 'accepted') installedInSession = true;
      else if (!installedInSession) promptMessage = 'Installation was dismissed. You can try again from the browser menu.';
    } catch {
      if (!installedInSession) promptMessage = 'The browser could not open the installation prompt. Check the browser menu for an install option.';
    } finally {
      prompting = false;
      if (dialog.open) {
        render();
        if (actions.hidden) close.focus();
      }
    }
  }

  function refreshDialog() {
    if (dialog.open) render();
  }

  for (const button of document.querySelectorAll('[data-install-open]')) {
    button.addEventListener('click', () => {
      if (dialog.open) return;
      render();
      dialog.showModal();
      close.focus();
    });
  }
  close.addEventListener('click', () => dialog.close());
  confirm.addEventListener('click', requestInstall);

  if (secureHosting) {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event;
      promptMessage = '';
      refreshDialog();
    });
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      installedInSession = true;
      promptMessage = '';
      refreshDialog();
    });
    window.addEventListener('online', refreshDialog);
    window.addEventListener('offline', refreshDialog);

    async function registerWorker() {
      try {
        if (navigator.serviceWorker) {
          await navigator.serviceWorker.register('./sw.js', { scope: './' });
          return;
        }
      } catch {
        // Installation guidance remains usable if offline caching is blocked.
      }
      workerFailed = true;
      refreshDialog();
    }

    if (document.readyState === 'complete') registerWorker();
    else window.addEventListener('load', registerWorker, { once: true });
  }
})();
