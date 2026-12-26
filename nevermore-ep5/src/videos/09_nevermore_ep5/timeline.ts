// Nevermore Episode 5 "Ten vs Archmage Merlin" — timeline VO asli 27.171 dtk.
// Timing jangkar jeda sunyi + interpolasi (estimasi, bukan Whisper).
// Caption kapital normal identik naskah Ihsan 47 kata / 7 baris. 8 angle kamera wajib.
export const FPS = 30;
export const OLD_TOTAL = 816;
export const WORDS: [string, number, number][] = [["Dia", 0.15, 0.294], ["benar-benar", 0.294, 0.822], ["akan", 0.822, 1.014], ["bertarung", 1.014, 1.446], ["melawan", 1.446, 1.782], ["Archmage", 1.782, 2.166], ["Merlin?!", 2.166, 2.55], ["Ten", 3.35, 3.489], ["akhirnya", 3.489, 3.86], ["menyadari", 3.86, 4.277], ["bahwa", 4.277, 4.509], ["lawannya", 4.509, 4.88], ["bukanlah", 4.88, 5.251], ["penyihir", 5.251, 5.622], ["biasa.", 5.622, 5.9], ["Namun,", 6.4, 6.704], ["semuanya", 6.704, 7.11], ["sudah", 7.11, 7.363], ["terlambat.", 7.363, 7.87], ["Merlin", 8.87, 9.143], ["kemudian", 9.143, 9.506], ["berkata...", 9.506, 9.96], ["Baiklah,", 10.76, 11.439], ["anak", 11.439, 11.779], ["muda.", 11.779, 12.203], ["Mari", 12.203, 12.543], ["kita", 12.543, 12.883], ["lihat", 12.883, 13.307], ["seberapa", 13.307, 13.986], ["hebat", 13.986, 14.411], ["sihirmu!", 14.411, 15.09], ["Apakah", 15.99, 16.361], ["Ten", 16.361, 16.546], ["benar-benar", 16.546, 17.225], ["mampu", 17.225, 17.534], ["mengalahkan", 17.534, 18.214], ["Archmage", 18.214, 18.708], ["Merlin?", 18.708, 19.14], ["Atau", 19.74, 19.96], ["justru", 19.96, 20.291], ["ini", 20.291, 20.456], ["akan", 20.456, 20.677], ["menjadi", 20.677, 21.062], ["kekalahan", 21.062, 21.558], ["terbesar", 21.558, 21.999], ["dalam", 21.999, 22.274], ["hidupnya?", 22.274, 22.77]];
export const CAPS: [number, number][] = [[0, 2], [3, 5], [6, 6], [7, 9], [10, 12], [13, 14], [15, 17], [18, 18], [19, 21], [22, 24], [25, 27], [28, 30], [31, 33], [34, 36], [37, 37], [38, 40], [41, 43], [44, 46]];
export const SHOT_START: Record<string, number> = {"s01": 0, "s02": 76, "s03": 100, "s04": 177, "s05": 236, "s06": 279, "s07": 299, "s08": 323, "s09": 366, "s10": 453, "s11": 480, "s12": 574, "s13": 592, "s14": 632, "s15": 683, "s16": 719};
export const SHOT_REAL: Record<string, number> = {"s01": 0.0, "s02": 2.55, "s03": 3.35, "s04": 5.9, "s05": 7.87, "s06": 9.3, "s07": 9.96, "s08": 10.76, "s09": 12.2, "s10": 15.09, "s11": 15.99, "s12": 19.14, "s13": 19.74, "s14": 21.06, "s15": 22.77, "s16": 23.97};
export const WORDS_REAL = WORDS;
export const END_REAL = 27.171;
export const VOICE_END = 27.171;
export const WARP: [number, number][] = [[0, 0], [27.171, 27.171]];
export const warp = (t: number) => t;
