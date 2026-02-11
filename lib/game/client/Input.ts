import { Vector2, normalize } from '../core/Physics';
 
export class InputManager {
  private scene: Phaser.Scene;
  private snake: any;
  private inputVector: Vector2 = { x: 1, y: 0 }; // Default forward
  private isBoosting: boolean = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  update(): { vector: Vector2, boost: boolean } {
    const pointer = this.scene.input.activePointer;
     
    const spaceKey = this.scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.isBoosting = pointer.isDown || (spaceKey?.isDown ?? false);
 
    const camera = this.scene.cameras.main;
    const centerX = camera.width / 2;
    const centerY = camera.height / 2;
     
    const dx = pointer.x - centerX;
    const dy = pointer.y - centerY;
   const deadZone = 10; 
    if (Math.abs(dx) > deadZone || Math.abs(dy) > deadZone) {
       this.inputVector = normalize({ x: dx, y: dy });
    }
    return { vector: this.inputVector, boost: this.isBoosting };
  }
}
