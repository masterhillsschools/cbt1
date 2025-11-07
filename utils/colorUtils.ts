// Function to convert HEX to RGB
export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? {
              r: parseInt(result[1], 16),
              g: parseInt(result[2], 16),
              b: parseInt(result[3], 16),
          }
        : null;
};

// Function to convert RGB to HSL
export const rgbToHsl = (r: number, g: number, b: number): { h: number; s: number; l: number } => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
};

// Function to convert HSL to RGB
export const hslToRgb = (h: number, s: number, l: number): { r: number; g: number; b: number } => {
    s /= 100;
    l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;

    if (h >= 0 && h < 60) { [r, g, b] = [c, x, 0]; }
    else if (h >= 60 && h < 120) { [r, g, b] = [x, c, 0]; }
    else if (h >= 120 && h < 180) { [r, g, b] = [0, c, x]; }
    else if (h >= 180 && h < 240) { [r, g, b] = [0, x, c]; }
    else if (h >= 240 && h < 300) { [r, g, b] = [x, 0, c]; }
    else if (h >= 300 && h < 360) { [r, g, b] = [c, 0, x]; }
    
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return { r, g, b };
};

// Function to convert a single RGB component to HEX
const componentToHex = (c: number): string => {
    const hex = c.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
};

// Function to convert RGB to HEX
export const rgbToHex = (r: number, g: number, b: number): string => {
    return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`;
};

// Function to generate a color palette from a base color
export const generatePalette = (baseHex: string): Record<string, string> | null => {
    const baseRgb = hexToRgb(baseHex);
    if (!baseRgb) return null;

    const baseHsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);
    const { h, s } = baseHsl;

    const palette: Record<string, string> = {};
    const lightnessStops: Record<string, number> = {
        '50': 95,
        '100': 90,
        '200': 80,
        '300': 70,
        '400': 60,
        '500': 50,
        '600': 45, // Often the main brand color
        '700': 35,
        '800': 25,
        '900': 15,
    };

    for (const [key, l] of Object.entries(lightnessStops)) {
        // Slightly desaturate lighter colors and saturate darker ones for a more natural feel
        const adjustedS = l > 70 ? s * 0.8 : (l < 30 ? Math.min(100, s * 1.1) : s);
        const rgb = hslToRgb(h, adjustedS, l);
        palette[key] = rgbToHex(rgb.r, rgb.g, rgb.b);
    }
    
    // Ensure the original color is represented, usually as 600
    palette['600'] = baseHex;

    return palette;
};

// Function to extract the dominant color from an image URL
export const getDominantColor = (imageUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = imageUrl;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                reject(new Error('Canvas context not available'));
                return;
            }

            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            const colorCounts: Record<string, number> = {};
            
            // Iterate over pixels, but skip some for performance
            const skip = 5;
            for (let i = 0; i < data.length; i += 4 * skip) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                const a = data[i + 3];

                // Ignore transparent or near-transparent pixels
                if (a < 128) continue;
                
                // Ignore very light and very dark colors to get a usable theme color
                const lightness = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
                if (lightness > 240 || lightness < 25) continue;

                const rgbString = `${r},${g},${b}`;
                colorCounts[rgbString] = (colorCounts[rgbString] || 0) + 1;
            }

            if (Object.keys(colorCounts).length === 0) {
                 resolve('#4f46e5'); // Default color if no suitable color found
                 return;
            }

            const sortedColors = Object.keys(colorCounts).sort((a, b) => colorCounts[b] - colorCounts[a]);
            const dominantRgb = sortedColors[0].split(',').map(Number);
            const dominantHex = rgbToHex(dominantRgb[0], dominantRgb[1], dominantRgb[2]);
            
            resolve(dominantHex);
        };
        img.onerror = (err) => {
            console.error("Error loading image for color extraction", err);
            resolve('#4f46e5'); // Return default on error
        };
    });
};