/* Upload de imagens para o modo demo: redimensiona no navegador e devolve data URL
   (guardado no localStorage). Mantém os arquivos pequenos (~máx 360px). */
(function () {
  function redimensiona(file, max, cb) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width: w, height: h } = img;
        if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
        else if (h > max) { w = Math.round(w * max / h); h = max; }
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        try { cb(c.toDataURL("image/jpeg", 0.82)); }
        catch (err) { cb(e.target.result); }
      };
      img.onerror = () => cb(null);
      img.src = e.target.result;
    };
    reader.onerror = () => cb(null);
    reader.readAsDataURL(file);
  }

  // Abre o seletor de arquivo e devolve o data URL já reduzido.
  window.pickImage = function (cb, max) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*"; inp.style.display = "none";
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      if (f.size > 12 * 1024 * 1024) { window.toast && window.toast("Imagem muito grande (máx. 12 MB).", "err"); return; }
      redimensiona(f, max || 360, (data) => { if (data) cb(data); else window.toast && window.toast("Não foi possível ler a imagem.", "err"); });
      inp.remove();
    };
    document.body.appendChild(inp); inp.click();
  };

  // Componente de campo de imagem reutilizável dentro de um modal/formulário.
  // containerSel: seletor do elemento que terá o preview; retorna via getter cb no clique.
  window.imgField = function (atual, label) {
    const id = "imgf_" + Math.random().toString(36).slice(2, 7);
    const preview = atual
      ? `background-image:url('${atual}');background-size:cover;background-position:center`
      : "";
    return `<div class="img-field">
      <div class="img-prev" id="${id}" style="${preview}" data-img="${atual || ""}">${atual ? "" : (window.ic ? ic("user") : "")}</div>
      <div><button type="button" class="btn ghost small" data-pick="${id}">${label || "Enviar imagem"}</button>
      <button type="button" class="btn ghost small" data-clear="${id}" style="${atual ? "" : "display:none"}">Remover</button>
      <div class="tiny muted-3" style="margin-top:4px">JPG ou PNG · reduzida automaticamente</div></div>
    </div>`;
  };
  // liga os botões do imgField dentro de um escopo (modal). Lê valor com elemento[data-img].
  window.bindImgFields = function (scope) {
    scope.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => {
      const prev = scope.querySelector("#" + b.dataset.pick);
      window.pickImage((data) => {
        prev.style.backgroundImage = `url('${data}')`; prev.style.backgroundSize = "cover"; prev.style.backgroundPosition = "center";
        prev.innerHTML = ""; prev.dataset.img = data;
        const cl = scope.querySelector(`[data-clear="${b.dataset.pick}"]`); if (cl) cl.style.display = "";
      });
    });
    scope.querySelectorAll("[data-clear]").forEach(b => b.onclick = () => {
      const prev = scope.querySelector("#" + b.dataset.clear);
      prev.style.backgroundImage = ""; prev.dataset.img = ""; prev.innerHTML = window.ic ? ic("user") : "";
      b.style.display = "none";
    });
  };
})();
