/* rub-qr: everything runs in the browser. No network calls, no storage. */
(function () {
  "use strict";

  /* qrcode-generator defaults to a legacy byte mapping. Switch it to UTF-8
     so Khmer text and emoji round-trip correctly. */
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];

  var $ = function (id) {
    return document.getElementById(id);
  };

  var SITE_URL = "https://kimhorp.github.io/rub-qr/";
  var MAX_FILE_BYTES = 20 * 1024 * 1024;

  var toastTimer = 0;

  function toast(message) {
    var el = $("toast");
    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove("is-visible");
    }, 1800);
  }

  /* Tabs --------------------------------------------------------------- */

  var tabDecode = $("tab-decode");
  var tabEncode = $("tab-encode");
  var panelDecode = $("panel-decode");
  var panelEncode = $("panel-encode");
  var tabs = [tabDecode, tabEncode];
  var panels = [panelDecode, panelEncode];

  function selectTab(index, moveFocus) {
    tabs.forEach(function (tab, i) {
      var active = i === index;
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });

    if (index === 1) {
      encodeText.focus({ preventScroll: true });
      history.replaceState(null, "", "#encode");
    } else {
      stopCamera();
      history.replaceState(null, "", location.pathname + location.search);
    }

    if (moveFocus) {
      tabs[index].focus();
    }
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectTab(index, false);
    });
  });

  document.querySelector(".tabs").addEventListener("keydown", function (event) {
    var current = tabs.indexOf(document.activeElement);
    if (current === -1) return;
    var next = current;

    if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;

    event.preventDefault();
    selectTab(next, true);
  });

  /* QR drawing --------------------------------------------------------- */

  function makeQR(text, ecc) {
    var qr = qrcode(0, ecc);
    qr.addData(text);
    qr.make();
    return qr;
  }

  function drawOnCanvas(canvas, qr, scale) {
    var count = qr.getModuleCount();
    var margin = 4;
    var total = count + margin * 2;
    var size = total * scale;
    var ctx = canvas.getContext("2d");

    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#000000";

    for (var row = 0; row < count; row += 1) {
      for (var col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) {
          ctx.fillRect((col + margin) * scale, (row + margin) * scale, scale, scale);
        }
      }
    }
  }

  function maxScaleFor(canvas, qr) {
    var total = qr.getModuleCount() + 8;
    var limit = canvas === $("demo-canvas") ? 240 : 336;
    return Math.max(2, Math.floor(limit / total));
  }

  function buildSVG(qr) {
    var count = qr.getModuleCount();
    var margin = 4;
    var scale = 10;
    var total = count + margin * 2;
    var size = total * scale;
    var path = "";

    for (var row = 0; row < count; row += 1) {
      for (var col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) {
          path += "M" + (col + margin) * scale + " " + (row + margin) * scale +
            "h" + scale + "v" + scale + "h-" + scale + "z";
        }
      }
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
      '" viewBox="0 0 ' + size + " " + size + '" shape-rendering="crispEdges" role="img" aria-label="QR code">' +
      '<rect width="100%" height="100%" fill="#ffffff"/>' +
      '<path d="' + path + '" fill="#000000"/></svg>';
  }

  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  /* Encoder ------------------------------------------------------------ */

  var encodeText = $("encode-text");
  var qrCanvas = $("qr-canvas");
  var qrMeta = $("qr-meta");
  var encodeStatus = $("encode-status");
  var encodeError = $("encode-error");
  var downloadPng = $("download-png");
  var downloadSvg = $("download-svg");
  var pngSize = $("png-size");
  var currentQR = null;
  var encodeTimer = 0;

  function currentECC() {
    return document.querySelector('input[name="ecc"]:checked').value;
  }

  function renderEncode() {
    var text = encodeText.value;
    var ecc = currentECC();

    encodeError.hidden = true;
    encodeError.textContent = "";

    if (!text) {
      currentQR = null;
      qrCanvas.getContext("2d").clearRect(0, 0, qrCanvas.width, qrCanvas.height);
      qrMeta.textContent = "Type or paste something to make a code";
      encodeStatus.hidden = false;
      encodeStatus.textContent = "Waiting for text";
      downloadPng.disabled = true;
      downloadSvg.disabled = true;
      return;
    }

    var qr;
    try {
      qr = makeQR(text, ecc);
    } catch (error) {
      currentQR = null;
      qrCanvas.getContext("2d").clearRect(0, 0, qrCanvas.width, qrCanvas.height);
      qrMeta.textContent = "No code to show";
      encodeStatus.hidden = false;
      encodeStatus.textContent = "Too much text";
      downloadPng.disabled = true;
      downloadSvg.disabled = true;
      encodeError.hidden = false;
      encodeError.textContent = "That is too much text for one QR at level " + ecc +
        ". Shorten it, or choose a lower correction level.";
      return;
    }

    currentQR = qr;
    drawOnCanvas(qrCanvas, qr, maxScaleFor(qrCanvas, qr));

    var bytes = new TextEncoder().encode(text).length;
    var count = qr.getModuleCount();
    var version = (count - 17) / 4;
    qrMeta.textContent = "Version " + version + ", " + count + " by " + count +
      " modules, " + bytes + " bytes, correction " + ecc;
    encodeStatus.hidden = true;
    encodeStatus.textContent = "";
    downloadPng.disabled = false;
    downloadSvg.disabled = false;
  }

  function scheduleRender() {
    window.clearTimeout(encodeTimer);
    encodeTimer = window.setTimeout(renderEncode, 120);
  }

  encodeText.addEventListener("input", scheduleRender);
  document.querySelectorAll('input[name="ecc"]').forEach(function (input) {
    input.addEventListener("change", renderEncode);
  });

  downloadPng.addEventListener("click", function () {
    if (!currentQR) return;
    var target = parseInt(pngSize.value, 10);
    var total = currentQR.getModuleCount() + 8;
    var scale = Math.max(2, Math.floor(target / total));
    var canvas = document.createElement("canvas");

    drawOnCanvas(canvas, currentQR, scale);
    canvas.toBlob(function (blob) {
      if (blob) saveBlob(blob, "rub-qr.png");
      else toast("Could not build the PNG");
    }, "image/png");
  });

  downloadSvg.addEventListener("click", function () {
    if (!currentQR) return;
    var blob = new Blob([buildSVG(currentQR)], { type: "image/svg+xml" });
    saveBlob(blob, "rub-qr.svg");
  });

  /* Decoder ------------------------------------------------------------ */

  var drop = $("drop");
  var fileInput = $("file");
  var pickButton = $("pick");
  var cameraButton = $("camera");
  var cameraWrap = $("camera-wrap");
  var video = $("video");
  var demo = $("decode-demo");
  var preview = $("preview-img");
  var result = $("decode-result");
  var resultText = $("result-text");
  var resultMeta = $("result-meta");
  var decodeStatus = $("decode-status");
  var decodeError = $("decode-error");
  var decodeEmptyError = $("decode-empty-error");
  var decodeEmptyErrorBody = $("decode-empty-error-body");
  var openLink = $("open-link");
  var toEncode = $("to-encode");
  var copyTextButton = $("copy-text");
  var decodeStage = $("decode-stage");
  var tool = $("tool");

  var currentPayload = "";
  var previewURL = "";
  var cameraStream = null;
  var cameraFrame = 0;
  var lastScanTime = 0;
  var viewBeforeCamera = null;
  var statusBeforeCamera = "";
  var scanCanvas = document.createElement("canvas");
  var scanCtx = scanCanvas.getContext("2d", { willReadFrequently: true });

  function setDecodeView(view) {
    demo.hidden = view !== "demo";
    preview.hidden = view !== "preview";
    cameraWrap.hidden = view !== "camera";
    result.hidden = view !== "result";
    decodeEmptyError.hidden = view !== "error";
    decodeStage.setAttribute("data-state", view);
  }

  function clearDecodeError() {
    decodeError.hidden = true;
    decodeError.textContent = "";
  }

  function showDecodeError(message) {
    decodeError.textContent = message;
    decodeError.hidden = false;
  }

  function presentResult(payload) {
    currentPayload = payload;
    resultText.textContent = payload || "(empty payload)";
    resultText.scrollTop = 0;

    var length = Array.from(payload).length;
    resultMeta.textContent = length + (length === 1 ? " character" : " characters");

    var linked = false;
    if (/^https?:\/\//i.test(payload)) {
      try {
        var parsed = new URL(payload);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          openLink.href = parsed.href;
          openLink.hidden = false;
          linked = true;
        }
      } catch (error) {
        linked = false;
      }
    }
    if (!linked) {
      openLink.hidden = true;
      openLink.removeAttribute("href");
    }

    toEncode.disabled = false;
    copyTextButton.disabled = false;
    setDecodeView("result");
    decodeStatus.textContent = "Code found";
    clearDecodeError();
  }

  function presentDecodeFailure(message) {
    decodeEmptyErrorBody.textContent = message;
    setDecodeView("error");
    decodeStatus.textContent = "No code found";
    currentPayload = "";
  }

  function decodeCanvasData(imageData) {
    return jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "attemptBoth"
    });
  }

  function decodePicture(source, width, height) {
    var maxSide = 2000;
    var factor = Math.min(1, maxSide / Math.max(width, height));
    var drawWidth = Math.max(1, Math.round(width * factor));
    var drawHeight = Math.max(1, Math.round(height * factor));

    scanCanvas.width = drawWidth;
    scanCanvas.height = drawHeight;
    scanCtx.drawImage(source, 0, 0, drawWidth, drawHeight);

    var imageData = scanCtx.getImageData(0, 0, drawWidth, drawHeight);
    return decodeCanvasData(imageData);
  }

  function loadFile(file) {
    if (!file) return;

    if (!file.type || file.type.indexOf("image/") !== 0) {
      showDecodeError("That file is not an image. Choose a PNG, JPEG, WebP, or GIF.");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      showDecodeError("That image is larger than 20 MB. Try a screenshot instead.");
      return;
    }

    clearDecodeError();
    stopCamera();

    if (previewURL) {
      URL.revokeObjectURL(previewURL);
      previewURL = "";
    }
    previewURL = URL.createObjectURL(file);
    preview.src = previewURL;
    setDecodeView("preview");
    decodeStatus.textContent = "Looking for a code";

    window.setTimeout(function () {
      var image = new Image();
      image.onload = function () {
        var code = decodePicture(image, image.naturalWidth, image.naturalHeight);
        if (code && typeof code.data === "string") {
          presentResult(code.data);
        } else {
          presentDecodeFailure("Try a sharper image, keep the whole code in frame, and leave some white space around it.");
        }
      };
      image.onerror = function () {
        presentDecodeFailure("The browser could not read that image. Try exporting it again as PNG or JPEG.");
      };
      image.src = previewURL;
    }, 30);
  }

  function openFilePicker() {
    fileInput.click();
  }

  drop.addEventListener("click", openFilePicker);
  drop.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFilePicker();
    }
  });

  pickButton.addEventListener("click", openFilePicker);

  fileInput.addEventListener("change", function () {
    if (fileInput.files && fileInput.files[0]) {
      loadFile(fileInput.files[0]);
    }
    fileInput.value = "";
  });

  ["dragenter", "dragover"].forEach(function (name) {
    drop.addEventListener(name, function (event) {
      event.preventDefault();
      drop.classList.add("is-over");
    });
  });

  drop.addEventListener("dragleave", function () {
    drop.classList.remove("is-over");
  });

  tool.addEventListener("dragover", function (event) {
    if (event.dataTransfer && Array.from(event.dataTransfer.types).indexOf("Files") !== -1) {
      event.preventDefault();
    }
  });

  tool.addEventListener("drop", function (event) {
    drop.classList.remove("is-over");
    if (!event.dataTransfer || !event.dataTransfer.files.length) return;
    event.preventDefault();
    selectTab(0, false);
    loadFile(event.dataTransfer.files[0]);
  });

  document.addEventListener("paste", function (event) {
    var items = event.clipboardData ? event.clipboardData.items : null;
    if (!items) return;

    for (var i = 0; i < items.length; i += 1) {
      if (items[i].type.indexOf("image/") === 0) {
        var file = items[i].getAsFile();
        if (file) {
          event.preventDefault();
          selectTab(0, false);
          loadFile(file);
        }
        return;
      }
    }
  });

  /* Camera ------------------------------------------------------------- */

  function stopCamera() {
    if (cameraFrame) {
      cancelAnimationFrame(cameraFrame);
      cameraFrame = 0;
    }
    if (cameraStream) {
      cameraStream.getTracks().forEach(function (track) {
        track.stop();
      });
      cameraStream = null;
    }
    video.srcObject = null;
    cameraButton.textContent = "Use camera";
    cameraButton.setAttribute("aria-pressed", "false");

    if (decodeStage.getAttribute("data-state") === "camera") {
      var restoreView = viewBeforeCamera || (previewURL ? "preview" : "demo");
      setDecodeView(restoreView);
      decodeStatus.textContent = statusBeforeCamera || "Waiting for an image";
    }
  }

  function scanFrame(time) {
    if (!cameraStream) return;
    cameraFrame = requestAnimationFrame(scanFrame);

    if (time - lastScanTime < 180) return;
    lastScanTime = time;
    if (video.readyState < 2 || !video.videoWidth) return;

    var videoWidth = video.videoWidth;
    var videoHeight = video.videoHeight;
    var factor = Math.min(1, 1200 / Math.max(videoWidth, videoHeight));
    var frameWidth = Math.max(1, Math.round(videoWidth * factor));
    var frameHeight = Math.max(1, Math.round(videoHeight * factor));

    scanCanvas.width = frameWidth;
    scanCanvas.height = frameHeight;
    scanCtx.drawImage(video, 0, 0, frameWidth, frameHeight);

    var frame = scanCtx.getImageData(0, 0, frameWidth, frameHeight);
    var code = decodeCanvasData(frame);
    if (code && typeof code.data === "string") {
      stopCamera();
      presentResult(code.data);
    }
  }

  async function startCamera() {
    if (cameraStream) {
      stopCamera();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showDecodeError("This browser does not expose a camera to the page. Choose an image instead.");
      return;
    }

    clearDecodeError();

    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });
    } catch (error) {
      var message = "Camera access was blocked. You can still choose an image.";
      if (error && error.name === "NotFoundError") {
        message = "No camera was found on this device. Choose an image instead.";
      }
      showDecodeError(message);
      return;
    }

    video.srcObject = cameraStream;
    try {
      await video.play();
    } catch (error) {
      /* Autoplay rejection is not fatal for a muted inline video. */
    }

    cameraButton.textContent = "Stop camera";
    cameraButton.setAttribute("aria-pressed", "true");
    viewBeforeCamera = decodeStage.getAttribute("data-state");
    statusBeforeCamera = decodeStatus.textContent;
    setDecodeView("camera");
    decodeStatus.textContent = "Point the camera at a code";
    lastScanTime = 0;
    cameraFrame = requestAnimationFrame(scanFrame);
  }

  cameraButton.addEventListener("click", startCamera);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopCamera();
  });

  /* Result actions ----------------------------------------------------- */

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      var helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.top = "-1000px";
      document.body.appendChild(helper);
      helper.focus();
      helper.select();
      helper.setSelectionRange(0, text.length);
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (error) {
        ok = false;
      }
      helper.remove();
      if (ok) resolve();
      else reject(new Error("copy failed"));
    });
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  copyTextButton.addEventListener("click", function () {
    if (!currentPayload) return;
    copyToClipboard(currentPayload).then(function () {
      toast("Copied to clipboard");
    }).catch(function () {
      toast("Copy failed. Select the text and copy it manually.");
    });
  });

  toEncode.addEventListener("click", function () {
    if (!currentPayload) return;
    encodeText.value = currentPayload;
    selectTab(1, false);
    renderEncode();
    toast("Moved to the encoder");
  });

  /* Demo and boot ------------------------------------------------------ */

  try {
    var demoQR = makeQR(SITE_URL, "M");
    drawOnCanvas($("demo-canvas"), demoQR, maxScaleFor($("demo-canvas"), demoQR));
  } catch (error) {
    /* The demo is decorative. The tool still works without it. */
  }

  encodeText.value = SITE_URL;
  renderEncode();

  if (location.hash === "#encode") {
    selectTab(1, false);
  }
})();
