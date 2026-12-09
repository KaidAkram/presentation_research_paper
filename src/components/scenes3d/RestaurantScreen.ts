import * as THREE from 'three';

const screens=new Map<string,THREE.CanvasTexture>();

export function makeRestaurantScreen(dish: 'pizza' | 'pasta' | 'sandwich') {
  if(screens.has(dish))return screens.get(dish)!;
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const x = c.getContext('2d')!;x.scale(2/3,2/3);
  x.fillStyle = '#eee9df'; x.fillRect(0, 0, 768, 1536);
  x.fillStyle = '#191d1b';
  x.font = '500 22px Inter, sans-serif'; x.fillText('9:41', 42, 46);
  x.fillText('5G', 628, 46); x.strokeStyle = '#191d1b'; x.lineWidth = 3; x.strokeRect(682, 27, 40, 18); x.fillRect(687, 32, 29, 8);
  x.beginPath(); x.roundRect(274, 16, 220, 45, 24); x.fill();
  x.fillStyle = '#6d7169'; x.font = '500 17px Inter, sans-serif'; x.fillText('THE SPATIAL MENU', 48, 132);
  x.fillStyle = '#242a23'; x.font = '500 59px Georgia, serif'; x.fillText('La Tavola', 45, 208);
  x.fillStyle = '#73796e'; x.font = '23px Inter, sans-serif'; x.fillText('Something worth looking closer at.', 48, 257);
  const gradient = x.createLinearGradient(0, 302, 768, 1020);
  gradient.addColorStop(0, '#d8d1c4'); gradient.addColorStop(1, '#b9b4a9');
  x.fillStyle = gradient; x.beginPath(); x.roundRect(28, 310, 712, 750, 28); x.fill();
  // Camera view, quiet table grain, and four restrained spatial corner brackets.
  for (let i = 0; i < 85; i++) { x.strokeStyle = `rgba(94,84,69,${i % 3 === 0 ? 0.04 : 0.018})`; x.beginPath(); x.moveTo(30, 320 + i * 9); x.lineTo(740, 340 + i * 9); x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,0.74)'; x.beginPath(); x.roundRect(61, 342, 221, 46, 23); x.fill();
  x.fillStyle = '#3d6543'; x.beginPath(); x.arc(84, 365, 5, 0, Math.PI * 2); x.fill();
  x.font = '500 17px Inter, sans-serif'; x.fillText('LIVE 3D PREVIEW', 101, 372);
  x.strokeStyle = 'rgba(255,255,255,0.65)'; x.lineWidth = 3;
  for (const [a, b, sx, sy] of [[92, 470, 1, 1], [676, 470, -1, 1], [92, 925, 1, -1], [676, 925, -1, -1]]) {
    x.beginPath(); x.moveTo(a + sx * 35, b); x.lineTo(a, b); x.lineTo(a, b + sy * 35); x.stroke();
  }
  x.fillStyle = '#faf8f1'; x.font = '20px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('Drag to explore your dish', 384, 1011); x.textAlign = 'left';
  x.fillStyle = '#73796e'; x.font = '500 17px Inter, sans-serif'; x.fillText('FROM OUR KITCHEN', 48, 1128);
  x.fillStyle = '#242a23'; x.font = '48px Georgia, serif'; x.fillText(dish === 'pizza' ? 'Pizza Diavola' : dish === 'pasta' ? 'Rigatoni al ragù' : 'The Club Sandwich', 46, 1192);
  x.fillStyle = '#73796e'; x.font = '22px Inter, sans-serif'; x.fillText(dish === 'pizza' ? 'Mozzarella · spicy salami · fresh basil' : dish === 'pasta' ? 'Slow-cooked ragù · basil · parmesan' : 'Toasted bread · garden-fresh fillings', 48, 1234);
  x.fillStyle = '#2d4636'; x.beginPath(); x.roundRect(45, 1295, 678, 101, 24); x.fill();
  x.fillStyle = '#f6f4eb'; x.font = '500 27px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('View on your table  ↗', 384, 1357);
  x.fillStyle = '#7c8176'; x.font = '19px Inter, sans-serif'; x.fillText('No app. Just your browser.', 384, 1450);
  x.fillStyle = '#282d26'; x.beginPath(); x.roundRect(266, 1502, 236, 8, 4); x.fill();
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 8;
  screens.set(dish,texture);
  return texture;
}
