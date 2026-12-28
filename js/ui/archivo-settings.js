G.ArchivoSettings = {
  init(root) {
    const panel = root.querySelector('.operations-settings-display');
    if (!panel || panel.querySelector('.archivo-group')) return;
    const controls = new Map(), settings = G.Settings;
    const status = document.createElement('output');
    function group(title) {
      const section = document.createElement('fieldset');
      section.className = 'archivo-group';
      const legend = document.createElement('legend');
      legend.textContent = title;
      section.append(legend);
      panel.append(section);
      return section;
    }
    function option(section, key, title, choices) {
      const label = document.createElement('label');
      label.textContent = title;
      const input = document.createElement(choices ? 'select' : 'input');
      input.name = key;
      if (choices) {
        for (const [value, caption] of choices) input.add(new Option(caption, value));
        input.value = settings.get(key);
      } else {
        input.type = 'checkbox';
        input.checked = settings.get(key);
      }
      input.onchange = () => {
        const value = choices ? choices[input.selectedIndex][0] : input.checked;
        settings.set(key, value);
        status.textContent = 'Aplicado solo en esta sesión';
        try {
          if (JSON.parse(localStorage.getItem('scp-survivor.settings'))?.[key] === value)
            status.textContent = 'Guardado en este dispositivo';
        } catch {}
      };
      controls.set(key, input);
      label.append(input);
      section.append(label);
    }
    const fx = group('Efectos y rendimiento');
    option(fx,'quality','Partículas',[['auto','Automático'],['high','Alta'],['mid','Media'],['low','Baja']]);
    option(fx,'sticker','Estilo Sticker · personajes y enemigos');
    option(fx,'gore','Gore · sangre y desmembramiento');
    option(fx,'calm','Reducir sacudidas');
    option(fx,'dmgNumbers','Mostrar daño');
    option(fx,'fps','Mostrar FPS');
    const touch = group('Control táctil');
    option(touch,'stick','Tamaño del joystick',[[0.8,'Pequeño'],[1,'Normal'],[1.25,'Grande']]);
    option(touch,'stickAlpha','Visibilidad',[[0.4,'40 %'],[0.7,'70 %'],[1,'100 %']]);
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.textContent = 'Restablecer efectos y control táctil';
    reset.onclick = () => {
      for (const [key, input] of controls) {
        input[input.type === 'checkbox' ? 'checked' : 'value'] = settings.DEF[key];
        input.onchange();
      }
    };
    touch.append(reset,status);
  }
};
