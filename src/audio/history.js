/**
 * Undo/redo history.
 *
 * Instead of storing a copy of the audio after every edit (which would use a
 * lot of memory for long episodes), we store the list of operations. The
 * current audio is always `renderEdits(original, history.operations)`.
 */
export class EditHistory {
  constructor() {
    this.operations = [];
    this.undone = [];
  }

  push(operation) {
    this.operations.push(operation);
    this.undone = [];
  }

  /** @returns {boolean} true if something was undone. */
  undo() {
    if (!this.canUndo) return false;
    this.undone.push(this.operations.pop());
    return true;
  }

  /** @returns {object|null} the operation to re-apply, or null. */
  redo() {
    if (!this.canRedo) return null;
    const operation = this.undone.pop();
    this.operations.push(operation);
    return operation;
  }

  reset() {
    this.operations = [];
    this.undone = [];
  }

  get canUndo() {
    return this.operations.length > 0;
  }

  get canRedo() {
    return this.undone.length > 0;
  }
}
