// Entry: three.js (r128, from npm) + the game. The game code lives in src/game/*.js fragments that are joined
// into one shared function scope by tools/vite-plugin-game.js (see src/game/manifest.json for the order).
import * as THREE from 'three';
import './a11y.css';
import runGame from 'virtual:game';

runGame(THREE);
