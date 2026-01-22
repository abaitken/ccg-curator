const width = 320; // We will scale the photo width to this
let height = 0; // This will be computed based on the input stream

let streaming = false;

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const photo = document.getElementById("photo");
const startButton = document.getElementById("start-button");
const allowButton = document.getElementById("permissions-button");

function toGrayscaleBT709(canvas) {
    const ctx = canvas.getContext("2d");
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // BT.709 luminance
        const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;

        data[i] = gray;     // R
        data[i + 1] = gray; // G
        data[i + 2] = gray; // B
        // data[i + 3] is alpha
    }

    ctx.putImageData(imgData, 0, 0);
}

function sobelEdgeDetect(canvas) {
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    const src = ctx.getImageData(0, 0, width, height);
    const dst = ctx.createImageData(width, height);

    const data = src.data;
    const out = dst.data;

    const w = width * 4;

    const gx = [-1,0,1, -2,0,2, -1,0,1];
    const gy = [-1,-2,-1, 0,0,0, 1,2,1];

    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {

            let px = 0, py = 0;
            let idx = (y * width + x) * 4;

            let k = 0;
            for (let ky = -1; ky <= 1; ky++) {
                for (let kx = -1; kx <= 1; kx++) {
                    const i = idx + (ky * w) + (kx * 4);
                    const gray = data[i]; // already grayscale
                    px += gray * gx[k];
                    py += gray * gy[k];
                    k++;
                }
            }

            const mag = Math.sqrt(px * px + py * py);
            out[idx] = out[idx+1] = out[idx+2] = mag;
            out[idx+3] = 255;
        }
    }

    ctx.putImageData(dst, 0, 0);
}

function threshold(canvas, level = 240) {
    const ctx = canvas.getContext("2d");
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = img.data;

    for (let i = 0; i < data.length; i += 4) {
        const v = data[i] > level ? 255 : 0;
        data[i] = data[i+1] = data[i+2] = v;
    }

    ctx.putImageData(img, 0, 0);
}


function takePicture() {
  const context = canvas.getContext("2d");
  if (width && height) {
    canvas.width = width;
    canvas.height = height;
    context.drawImage(video, 0, 0, width, height);
    
    toGrayscaleBT709(canvas);
    sobelEdgeDetect(canvas);
    threshold(canvas, 240); //180

    const data = canvas.toDataURL("image/png");
    photo.setAttribute("src", data);
  } else {
    clearPhoto();
  }
}

allowButton.addEventListener("click", () => {
  navigator.mediaDevices
    .getUserMedia({ video: true, audio: false })
    .then((stream) => {
      video.srcObject = stream;
      video.play();
    })
    .catch((err) => {
      console.error(`An error occurred: ${err}`);
    });
});
video.addEventListener("canplay", (ev) => {
  if (!streaming) {
    height = video.videoHeight / (video.videoWidth / width);

    video.setAttribute("width", width);
    video.setAttribute("height", height);
    canvas.setAttribute("width", width);
    canvas.setAttribute("height", height);
    streaming = true;
  }
});
startButton.addEventListener("click", (ev) => {
  takePicture();
  ev.preventDefault();
});