import type Phaser from 'phaser';
import { blob, curve, linear, paint, poly, radial, type Ctx } from '../utils/canvas';
import type { Look } from './Humanoid';

/** The Emberborn: slate coat, pale hair, a live coal where the heart should be. */
export const PLAYER_LOOK: Look = {
  scale: 1, thigh: 19, shin: 19, torso: 27, upper: 14, fore: 14, limb: 1,
  leg: '#1c2338', legLit: '#6f86ab', arm: '#26304b', armLit: '#8fa8cf', hand: '#d9b79a',
  drawTorso(g) {
    g.fillStyle = linear(g, -28, 6, [[0, '#33405f'], [1, '#1d2540']]); curve(g, [-9, 4, -8, -12, -10, -24, -4, -30, 5, -30, 10, -24, 9, -10, 9, 4]); g.fill();
    g.strokeStyle = '#a4bce0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(9, -23); g.quadraticCurveTo(9.5, -10, 8.5, 2); g.stroke();
    g.strokeStyle = '#10162a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -3); g.lineTo(9, -2); g.stroke(); g.fillStyle = '#e8a94e'; g.fillRect(1, -5, 5, 5);
    radial(g, 3, -18, 9, [[0, 'rgba(255,214,140,1)'], [0.35, 'rgba(255,150,60,0.75)'], [1, 'rgba(255,120,40,0)']]);
    g.strokeStyle = '#ffd68c'; g.lineWidth = 1; g.beginPath(); g.moveTo(3, -24); g.lineTo(2, -19); g.lineTo(5, -17); g.lineTo(3, -11); g.stroke();
  },
  drawHead(g) {
    g.fillStyle = '#d9b79a'; curve(g, [-5, 1, -7, -8, -4, -17, 5, -18, 9, -11, 8, -4, 3, 1]); g.fill();
    g.fillStyle = '#b98f78'; curve(g, [-5, 1, -6, -6, 0, -3, 3, 1]); g.fill();
    g.fillStyle = '#1b1420'; blob(g, 5.4, -9, 1.2, 2.2); g.fillStyle = '#ffcf7a'; blob(g, 5.7, -9.4, 0.7, 1.2);
    g.fillStyle = linear(g, -26, -2, [[0, '#f4f1ea'], [1, '#aeb4c8']]);
    curve(g, [-7, 1, -13, -6, -11, -18, -4, -25, 5, -25, 11, -18, 10, -13, 5, -17, 1, -14, -2, -9, -3, -2]); g.fill();
    poly(g, [-9, -20, -18, -15, -11, -12]); g.fill(); poly(g, [-10, -13, -17, -5, -8, -5]); g.fill(); poly(g, [2, -24, 13, -21, 9, -13]); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(-8, -18); g.quadraticCurveTo(-2, -24, 6, -23); g.stroke();
  },
  drawSkirt(g) {
    g.fillStyle = linear(g, -2, 26, [[0, '#222b47'], [1, '#141a2e']]); g.beginPath(); g.moveTo(-9, -4); g.quadraticCurveTo(-15, 12, -17, 25); g.lineTo(-10, 21); g.lineTo(-7, 26); g.lineTo(-2, 20); g.lineTo(3, 24); g.quadraticCurveTo(7, 10, 9, -4); g.fill();
    g.strokeStyle = '#e8a94e'; g.globalAlpha = 0.8; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-17, 24); g.lineTo(-10, 20); g.lineTo(-7, 25); g.lineTo(-2, 19); g.lineTo(3, 23); g.stroke();
  },
};
export const HOLLOW_LOOK: Look = {
  scale: 1.06, thigh: 19, shin: 19, torso: 29, upper: 15, fore: 15, limb: 0.88,
  leg: '#2a2730', legLit: '#8d8496', arm: '#38323c', armLit: '#a89aa6', hand: '#cfc3ae',
  drawTorso(g) {
    g.fillStyle = linear(g, -32, 6, [[0, '#4a4048'], [1, '#221d28']]); curve(g, [-8, 4, -8, -10, -14, -24, -8, -33, 6, -32, 12, -24, 8, -10, 7, 4]); g.fill();
    g.strokeStyle = '#cfc3ae'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-4, -9 - i * 6); g.quadraticCurveTo(4, -6 - i * 6, 8, -11 - i * 6); g.stroke(); }
    g.fillStyle = '#6a5a4c'; curve(g, [-15, -22, -13, -32, -3, -34, 0, -26, -7, -20]); g.fill(); g.strokeStyle = '#b39a7a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-14, -26); g.quadraticCurveTo(-9, -34, -2, -32); g.stroke();
    radial(g, 2, -15, 7, [[0, 'rgba(230,120,255,0.9)'], [1, 'rgba(150,50,220,0)']]);
  },
  drawHead(g) {
    g.fillStyle = '#d6cab4'; curve(g, [-6, 0, -8, -9, -4, -18, 5, -18, 9, -10, 7, -3, 3, 1]); g.fill();
    g.fillStyle = '#1a121e'; blob(g, 4.5, -8.5, 2.8, 3.2); for (let i = 0; i < 3; i++) g.fillRect(2 + i * 2.2, -2.4, 1, 3);
    g.fillStyle = '#eb9dff'; blob(g, 5, -8.5, 1.5);
    g.fillStyle = '#51474c'; curve(g, [-10, -5, -11, -15, -4, -24, 6, -23, 11, -14, 3, -14, -4, -11]); g.fill(); g.strokeStyle = '#a4937f'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-9, -15); g.quadraticCurveTo(-3, -23, 6, -22); g.stroke();
    g.fillStyle = '#7a3f5a'; poly(g, [-4, -23, -20, -27, -12, -18]); g.fill();
  },
  drawSkirt(g) { g.fillStyle = '#3d2a3c'; g.beginPath(); g.moveTo(-9, -4); g.lineTo(-13, 20); g.lineTo(-8, 15); g.lineTo(-5, 24); g.lineTo(-1, 14); g.lineTo(4, 20); g.lineTo(8, -4); g.fill(); },
};
export const BRUTE_LOOK: Look = {
  scale: 1.62, thigh: 15, shin: 15, torso: 34, upper: 21, fore: 21, limb: 1.7,
  leg: '#22281f', legLit: '#6f8a5a', arm: '#2c3527', armLit: '#8aa86a', hand: '#4a3d33',
  drawTorso(g) {
    g.fillStyle = linear(g, -40, 6, [[0, '#46543a'], [1, '#1b2119']]); curve(g, [-15, 6, -20, -10, -24, -28, -12, -42, 8, -42, 20, -30, 19, -10, 13, 6]); g.fill();
    g.strokeStyle = '#a4c47a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-22, -28); g.quadraticCurveTo(-10, -42, 8, -41); g.stroke();
    g.fillStyle = '#6d5a48'; for (const [x, y, a] of [[-18, -34, -2.4], [-10, -42, -1.9], [0, -43, -1.4], [10, -40, -1]]) poly(g, [x - 4, y + 4, x + Math.cos(a) * 17, y + Math.sin(a) * 17, x + 5, y + 2]), g.fill();
    g.strokeStyle = '#151a12'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-4, -14); g.lineTo(-9, -26); g.moveTo(8, 2); g.lineTo(12, -16); g.stroke();
    radial(g, 6, -20, 12, [[0, 'rgba(235,130,255,1)'], [0.4, 'rgba(190,70,240,0.6)'], [1, 'rgba(150,50,220,0)']]);
  },
  drawHead(g) {
    g.fillStyle = '#39442f'; curve(g, [-8, 4, -11, -6, -5, -15, 6, -14, 13, -5, 10, 4, 2, 7]); g.fill(); g.fillStyle = '#6d5a48'; poly(g, [-4, -13, -13, -25, 2, -14]); g.fill(); poly(g, [5, -13, 13, -26, 10, -9]); g.fill();
    g.fillStyle = '#f0a8ff'; blob(g, 7, -4, 2.4, 1.6, 0.3); blob(g, 1.5, -4, 1.7, 1.3, 0.3);
  },
};
export const WREN_LOOK: Look = {
  scale: 0.86, thigh: 16, shin: 16, torso: 25, upper: 13, fore: 13, limb: 0.95,
  leg: '#3a3040', legLit: '#8a7a90', arm: '#7a4a3e', armLit: '#dba37a', hand: '#8a5a44',
  drawTorso(g) { g.fillStyle = linear(g, -28, 6, [[0, '#a4604a'], [1, '#5f342f']]); curve(g, [-9, 6, -9, -12, -9, -24, -3, -29, 5, -28, 9, -22, 9, -8, 10, 6]); g.fill(); g.strokeStyle = '#f0c090'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(8, -22); g.lineTo(9, 3); g.stroke(); },
  drawHead(g) {
    g.fillStyle = '#8a5a44'; curve(g, [-5, 1, -7, -8, -4, -17, 5, -18, 9, -11, 7, -3, 3, 1]); g.fill(); g.fillStyle = '#1b1014'; blob(g, 5, -8.5, 1.2, 2);
    g.fillStyle = '#c8813f'; curve(g, [-9, 3, -13, -8, -10, -22, 0, -28, 10, -21, 10, -14, 3, -17, -2, -11, -3, 3]); g.fill(); g.strokeStyle = '#f0c078'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-10, -18); g.quadraticCurveTo(-3, -28, 9, -20); g.stroke();
  },
  drawSkirt(g) { g.fillStyle = linear(g, -4, 32, [[0, '#7a4438'], [1, '#48282a']]); g.beginPath(); g.moveTo(-10, -5); g.quadraticCurveTo(-17, 16, -17, 32); g.lineTo(13, 32); g.quadraticCurveTo(13, 12, 10, -5); g.fill(); },
};

/** Weapons hang from the grip and point down the forearm. */
export function makeWeaponTextures(s: Phaser.Scene) {
  const W = (key: string, h: number, d: (g: Ctx) => void) => paint(s, key, 100, h, (g) => { g.translate(50, h * 0.16); d(g); }, 3);
  W('wp_sword', 90, (g) => {
    g.fillStyle = '#5b3a2a'; g.fillRect(-1.8, -9, 3.6, 13); g.fillStyle = '#e8a94e'; blob(g, 0, -10, 2.8); g.beginPath(); g.moveTo(-8, 3); g.quadraticCurveTo(0, 8, 8, 3); g.lineTo(7, 6); g.quadraticCurveTo(0, 10, -7, 6); g.fill();
    const gr = g.createLinearGradient(-4, 0, 4, 0); gr.addColorStop(0, '#8fa3c4'); gr.addColorStop(0.5, '#f4f8ff'); gr.addColorStop(1, '#6b7d9e'); g.fillStyle = gr; poly(g, [-3.4, 7, 3.4, 7, 2.6, 52, 0, 62, -2.6, 52]); g.fill();
    g.strokeStyle = '#ffb45c'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 9); g.lineTo(0, 48); g.stroke();
  });
  W('wp_greatsword', 124, (g) => {
    g.fillStyle = '#3a2c28'; g.fillRect(-2.2, -14, 4.4, 20); g.fillStyle = '#8a7a58'; blob(g, 0, -15, 3.6); g.fillRect(-13, 4, 26, 4.5);
    const gr = g.createLinearGradient(-9, 0, 9, 0); gr.addColorStop(0, '#4b5a58'); gr.addColorStop(0.45, '#c6d4c8'); gr.addColorStop(0.55, '#90a49a'); gr.addColorStop(1, '#3c4a48'); g.fillStyle = gr; poly(g, [-7, 8, 7, 8, 9, 78, 3, 93, -8, 82]); g.fill();
    g.strokeStyle = '#7cc47a'; g.lineWidth = 1.3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-3, 18 + i * 15); g.lineTo(3, 24 + i * 15); g.lineTo(-2, 28 + i * 15); g.stroke(); }
  });
  W('wp_bow', 90, (g) => {
    g.strokeStyle = '#7a5a3a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(-22, 8, 0, 6); g.quadraticCurveTo(22, 8, 34, -6); g.stroke();
    g.strokeStyle = '#d8b070'; g.lineWidth = 1.2; g.stroke(); g.strokeStyle = 'rgba(240,250,255,0.8)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-34, -6); g.lineTo(34, -6); g.stroke(); g.fillStyle = '#7cc47a'; blob(g, -26, 3, 3, 1.6); blob(g, 26, 3, 3, 1.6);
  });
  W('wp_spear', 150, (g) => { // gripped a third of the way up the pole
    g.strokeStyle = '#6a4c34'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 82); g.stroke(); g.strokeStyle = '#a8805a'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, -20); g.lineTo(1, 80); g.stroke();
    g.fillStyle = '#e8a94e'; g.fillRect(-4, 76, 8, 5); const gr = g.createLinearGradient(-7, 0, 7, 0); gr.addColorStop(0, '#7d8ba6'); gr.addColorStop(0.5, '#eef4ff'); gr.addColorStop(1, '#5a6884'); g.fillStyle = gr; poly(g, [-3, 80, 3, 80, 7, 90, 0, 110, -7, 90]); g.fill(); g.fillStyle = '#c8442c'; poly(g, [-3, 72, -11, 62, -2, 66]); g.fill(); poly(g, [3, 72, 9, 58, 2, 66]); g.fill();
  });
  W('wp_twins', 66, (g) => { g.fillStyle = '#3a2a24'; g.fillRect(-2, -7, 4, 11); g.fillStyle = '#e8a94e'; g.fillRect(-5, 3, 10, 2.6); const gr = g.createLinearGradient(-5, 0, 5, 0); gr.addColorStop(0, '#b87a4a'); gr.addColorStop(0.5, '#ffe9c8'); gr.addColorStop(1, '#9aa4b8'); g.fillStyle = gr; g.beginPath(); g.moveTo(-3, 6); g.quadraticCurveTo(-7, 24, 3, 42); g.quadraticCurveTo(5, 22, 3, 6); g.fill(); });
  W('wp_staff', 130, (g) => { g.strokeStyle = '#4a3a4a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 58); g.bezierCurveTo(0, 82, 20, 80, 17, 64); g.stroke(); g.strokeStyle = '#a88ab0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(1, -18); g.lineTo(1, 58); g.stroke(); radial(g, 13, 66, 13, [[0, '#f0fff8'], [0.35, 'rgba(140,255,220,0.8)'], [1, 'rgba(80,220,190,0)']]); });
  W('wp_rust', 90, (g) => { g.fillStyle = '#3a2c28'; g.fillRect(-1.8, -9, 3.6, 13); g.fillRect(-7, 3, 14, 3); g.fillStyle = '#8d7f7c'; poly(g, [-3.6, 6, 3.6, 6, 4, 30, 2, 33, 4, 46, -1, 56, -3, 40, -4, 28]); g.fill(); g.strokeStyle = '#c99ad8'; g.lineWidth = 1; g.beginPath(); g.moveTo(3, 8); g.lineTo(3.4, 28); g.stroke(); });
  W('wp_club', 90, (g) => { g.fillStyle = '#4a382c'; poly(g, [-3, -10, 3, -10, 8, 34, 12, 48, 4, 58, -8, 56, -12, 44, -7, 28]); g.fill(); g.fillStyle = '#8a7058'; for (const [x, y] of [[-10, 40], [11, 36], [-8, 54], [9, 54], [0, 30]]) poly(g, [x - 3, y - 3, x * 1.7, y + 2, x + 3, y + 4]), g.fill(); });
  W('wp_lantern', 60, (g) => { g.strokeStyle = '#c8a060'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 8); g.stroke(); g.fillStyle = '#3a2a20'; g.fillRect(-6, 8, 12, 3); g.fillRect(-6, 24, 12, 3); radial(g, 0, 17, 14, [[0, '#fff0c0'], [0.4, 'rgba(255,190,90,0.8)'], [1, 'rgba(255,160,60,0)']]); });
  paint(s, 'shield', 40, 60, (g) => { g.fillStyle = linear(g, 0, 60, [[0, '#7a6a64'], [1, '#3a3038']]); curve(g, [6, 6, 20, 1, 34, 6, 35, 32, 20, 58, 5, 32]); g.fill(); g.strokeStyle = '#c0a890'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#7a3f5a'; blob(g, 20, 25, 7, 9); }, 2);
}
