/**
 * AVL Tree Implementation
 *
 * AVL trees are self-balancing BSTs where for every node, the height difference
 * between left and right subtrees (balance factor) is at most 1.
 * Balance factor = height(left) - height(right).
 *
 * When |balance factor| > 1 we rebalance using rotations:
 * - LL (Left-Left):  single right rotation
 * - RR (Right-Right): single left rotation
 * - LR (Left-Right):  left rotate left child, then right rotate node
 * - RL (Right-Left):  right rotate right child, then left rotate node
 */

class AVLNode {
  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
    this.height = 1;
  }
}

class AVLTree {
  constructor() {
    this.root = null;
    this.rotationLog = [];
  }

  /** Returns the height of a node (0 for null). */
  _getHeight(node) {
    return node ? node.height : 0;
  }

  /** Balance factor = left subtree height - right subtree height. */
  _getBalanceFactor(node) {
    if (!node) return 0;
    return this._getHeight(node.left) - this._getHeight(node.right);
  }

  /** Recompute height after structural change. */
  _updateHeight(node) {
    if (!node) return;
    node.height = 1 + Math.max(
      this._getHeight(node.left),
      this._getHeight(node.right)
    );
  }

  /** Right rotation: used when left subtree is heavier (LL case). */
  _rightRotate(z) {
    const y = z.left;
    const T3 = y.right;
    y.right = z;
    z.left = T3;
    this._updateHeight(z);
    this._updateHeight(y);
    return y;
  }

  /** Left rotation: used when right subtree is heavier (RR case). */
  _leftRotate(z) {
    const y = z.right;
    const T2 = y.left;
    y.left = z;
    z.right = T2;
    this._updateHeight(z);
    this._updateHeight(y);
    return y;
  }

  /**
   * Rebalance after insert: check balance factor and perform rotation if needed.
   * Logs rotation with step message for UI: "Balance factor became X at node Y → ..."
   */
  _rebalance(node, value) {
    this._updateHeight(node);
    const bf = this._getBalanceFactor(node);

    // Left-Left: single right rotation
    if (bf > 1 && value < node.left.value) {
      const msg = `Balance factor became ${bf} at node ${node.value} → Performing Right Rotation (LL)`;
      this.rotationLog.push({
        type: 'LL',
        nodeValue: node.value,
        balanceFactor: bf,
        stepMessage: msg,
        affectedValues: [node.value, node.left?.value].filter(Boolean),
      });
      return this._rightRotate(node);
    }

    // Right-Right: single left rotation
    if (bf < -1 && value > node.right.value) {
      const msg = `Balance factor became ${bf} at node ${node.value} → Performing Left Rotation (RR)`;
      this.rotationLog.push({
        type: 'RR',
        nodeValue: node.value,
        balanceFactor: bf,
        stepMessage: msg,
        affectedValues: [node.value, node.right?.value].filter(Boolean),
      });
      return this._leftRotate(node);
    }

    // Left-Right: left on left child, then right on node
    if (bf > 1 && value > node.left.value) {
      const msg = `Balance factor became ${bf} at node ${node.value} → Performing LR (Left on left child, then Right rotation)`;
      this.rotationLog.push({
        type: 'LR',
        nodeValue: node.value,
        balanceFactor: bf,
        stepMessage: msg,
        affectedValues: [node.value, node.left?.value].filter(Boolean),
      });
      node.left = this._leftRotate(node.left);
      return this._rightRotate(node);
    }

    // Right-Left: right on right child, then left on node
    if (bf < -1 && value < node.right.value) {
      const msg = `Balance factor became ${bf} at node ${node.value} → Performing RL (Right on right child, then Left rotation)`;
      this.rotationLog.push({
        type: 'RL',
        nodeValue: node.value,
        balanceFactor: bf,
        stepMessage: msg,
        affectedValues: [node.value, node.right?.value].filter(Boolean),
      });
      node.right = this._rightRotate(node.right);
      return this._leftRotate(node);
    }

    return node;
  }

  _insertNode(node, value) {
    if (!node) return new AVLNode(value);
    if (value < node.value) {
      node.left = this._insertNode(node.left, value);
    } else if (value > node.value) {
      node.right = this._insertNode(node.right, value);
    } else {
      return node;
    }
    return this._rebalance(node, value);
  }

  insert(value) {
    this.rotationLog = [];
    this.root = this._insertNode(this.root, value);
    return this.rotationLog;
  }

  insertMany(values) {
    const allRotations = [];
    for (const v of values) {
      const num = typeof v === 'number' ? v : Number(String(v).trim());
      if (Number.isNaN(num)) continue;
      const rotations = this.insert(num);
      allRotations.push(...rotations.map(r => ({ ...r, insertedValue: num })));
    }
    return allRotations;
  }

  _minValueNode(node) {
    let current = node;
    while (current && current.left) current = current.left;
    return current;
  }

  /** Rebalance after delete: same four cases (LL, RR, LR, RL). */
  _rebalanceDelete(node) {
    this._updateHeight(node);
    const bf = this._getBalanceFactor(node);

    if (bf > 1) {
      const leftBF = this._getBalanceFactor(node.left);
      const stepMessage = leftBF >= 0
        ? `Balance factor became ${bf} at node ${node.value} → Right Rotation (LL) after delete`
        : `Balance factor became ${bf} at node ${node.value} → LR (Left then Right) after delete`;
      if (leftBF >= 0) {
        this.rotationLog.push({
          type: 'LL',
          nodeValue: node.value,
          balanceFactor: bf,
          stepMessage,
          affectedValues: [node.value, node.left?.value].filter(Boolean),
        });
        return this._rightRotate(node);
      }
      this.rotationLog.push({
        type: 'LR',
        nodeValue: node.value,
        balanceFactor: bf,
        stepMessage,
        affectedValues: [node.value, node.left?.value].filter(Boolean),
      });
      node.left = this._leftRotate(node.left);
      return this._rightRotate(node);
    }

    if (bf < -1) {
      const rightBF = this._getBalanceFactor(node.right);
      const stepMessage = rightBF <= 0
        ? `Balance factor became ${bf} at node ${node.value} → Left Rotation (RR) after delete`
        : `Balance factor became ${bf} at node ${node.value} → RL (Right then Left) after delete`;
      if (rightBF <= 0) {
        this.rotationLog.push({
          type: 'RR',
          nodeValue: node.value,
          balanceFactor: bf,
          stepMessage,
          affectedValues: [node.value, node.right?.value].filter(Boolean),
        });
        return this._leftRotate(node);
      }
      this.rotationLog.push({
        type: 'RL',
        nodeValue: node.value,
        balanceFactor: bf,
        stepMessage,
        affectedValues: [node.value, node.right?.value].filter(Boolean),
      });
      node.right = this._rightRotate(node.right);
      return this._leftRotate(node);
    }

    return node;
  }

  _deleteNode(node, value) {
    if (!node) return null;
    if (value < node.value) {
      node.left = this._deleteNode(node.left, value);
    } else if (value > node.value) {
      node.right = this._deleteNode(node.right, value);
    } else {
      if (!node.left && !node.right) return null;
      if (!node.left) return node.right;
      if (!node.right) return node.left;
      const minNode = this._minValueNode(node.right);
      node.value = minNode.value;
      node.right = this._deleteNode(node.right, minNode.value);
    }
    return this._rebalanceDelete(node);
  }

  delete(value) {
    this.rotationLog = [];
    const num = typeof value === 'number' ? value : Number(value);
    if (Number.isNaN(num)) return [];
    this.root = this._deleteNode(this.root, num);
    return this.rotationLog;
  }

  /** Returns the height of the tree (0 if empty). */
  getTreeHeight() {
    return this.root ? this.root.height : 0;
  }

  /** Build a hierarchy for D3: { name, value, height, balanceFactor, children }. */
  toHierarchy() {
    if (!this.root) return null;

    const build = (node) => {
      if (!node) return null;
      const bf = (node.left ? node.left.height : 0) - (node.right ? node.right.height : 0);
      return {
        name: String(node.value),
        value: node.value,
        height: node.height,
        balanceFactor: bf,
        children: [build(node.left), build(node.right)].filter(Boolean),
      };
    };

    return build(this.root);
  }

  inorder() {
    const out = [];
    const walk = (node) => {
      if (!node) return;
      walk(node.left);
      out.push(node.value);
      walk(node.right);
    };
    walk(this.root);
    return out;
  }

  preorder() {
    const out = [];
    const walk = (node) => {
      if (!node) return;
      out.push(node.value);
      walk(node.left);
      walk(node.right);
    };
    walk(this.root);
    return out;
  }

  postorder() {
    const out = [];
    const walk = (node) => {
      if (!node) return;
      walk(node.left);
      walk(node.right);
      out.push(node.value);
    };
    walk(this.root);
    return out;
  }
}
