/**
 * AVL Tree Analyzer - UI, D3 visualization, zoom/drag, and animations
 */

const tree = new AVLTree();

// DOM elements
const numberInput = document.getElementById('number-input');
const deleteInput = document.getElementById('delete-input');
const insertBtn = document.getElementById('insert-btn');
const deleteBtn = document.getElementById('delete-btn');
const resetBtn = document.getElementById('reset-btn');
const treeContainer = document.getElementById('tree-container');
const treeSvg = document.getElementById('tree-svg');
const stepPanel = document.getElementById('step-panel');
const stepMessage = document.getElementById('step-message');
const treeHeightEl = document.getElementById('tree-height');
const lastRotationEl = document.getElementById('last-rotation');
const inorderEl = document.getElementById('inorder');
const preorderEl = document.getElementById('preorder');
const postorderEl = document.getElementById('postorder');

// Layout and zoom
const LAYOUT_WIDTH = 900;
const LAYOUT_HEIGHT = 420;
let lastInsertedValues = new Set();
let rotationHighlightValues = new Set();
let hasRenderedTree = false;

function parseNumbers(str) {
  return str
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n));
}

function getTreeData() {
  return tree.toHierarchy();
}

/**
 * Renders the AVL tree with D3: zoom/drag, node circles with value,
 * and h/bf labels beside each node. Animates new nodes (scale-in) and
 * highlights nodes involved in the last rotation.
 */
function renderTree() {
  const data = getTreeData();
  const container = d3.select('#tree-container');
  const svg = d3.select('#tree-svg');

  container.classed('empty', !data);

  if (!data) {
    svg.selectAll('*').remove();
    hasRenderedTree = false;
    updateInfoPanel();
    return;
  }

  const root = d3.hierarchy(data, (d) => d.children);
  root.sum(() => 1);

  const treeLayout = d3.tree().size([LAYOUT_WIDTH, LAYOUT_HEIGHT]);
  treeLayout(root);

  const nodes = root.descendants();
  const links = root.links();

  // Ensure SVG has size and clear previous content except zoom behavior
  const containerWidth = treeContainer.offsetWidth || LAYOUT_WIDTH;
  const containerHeight = 400;
  svg.attr('width', containerWidth).attr('height', containerHeight).attr('viewBox', [0, 0, containerWidth, containerHeight]);

  // Remove old content (zoom will be re-applied)
  svg.selectAll('*').remove();

  // Group for zoom/pan
  const g = svg.append('g').attr('class', 'zoom-group');

  // Center the tree on first render; preserve zoom/pan on re-renders
  const rootX = root.x;
  const initialTx = (containerWidth - LAYOUT_WIDTH) / 2 - rootX + LAYOUT_WIDTH / 2;
  const initialTy = 28;
  const initialTransform = d3.zoomIdentity.translate(initialTx, initialTy);

  const zoom = d3
    .zoom()
    .scaleExtent([0.2, 4])
    .on('zoom', (event) => {
      g.attr('transform', event.transform);
    });

  svg.call(zoom);

  if (!hasRenderedTree) {
    svg.call(zoom.transform, initialTransform);
    hasRenderedTree = true;
  } else {
    g.attr('transform', d3.zoomTransform(svg.node()));
  }

  // Optional: reset zoom double-click
  svg.on('dblclick.zoom', null);

  // Links (smooth clean lines)
  const link = g
    .append('g')
    .attr('class', 'links')
    .selectAll('.link')
    .data(links)
    .join('path')
    .attr('class', 'link')
    .attr('d', d3.linkVertical().x((d) => d.x).y((d) => d.y))
    .attr('stroke', '#e2e8f0')
    .attr('stroke-width', 1.5)
    .attr('fill', 'none')
    .style('opacity', 0)
    .transition()
    .duration(280)
    .style('opacity', 1);

  // Node group: circle + value inside + h/bf beside
  const node = g
    .append('g')
    .attr('class', 'nodes')
    .selectAll('.node')
    .data(nodes)
    .join('g')
    .attr('class', (d) => {
      let c = 'node';
      if (lastInsertedValues.has(d.data.value)) c += ' node-new';
      if (rotationHighlightValues.has(d.data.value)) c += ' node-highlight';
      return c;
    })
    .attr('transform', (d) => `translate(${d.x},${d.y})`);

  // Circle with value inside
  const circle = node.append('circle').attr('class', 'node-circle').attr('r', 26).attr('stroke', '#3b82f6').attr('stroke-width', 2).attr('fill', '#ffffff').attr('cx', 0).attr('cy', 0);

  // Value inside circle
  node
    .append('text')
    .attr('class', 'node-value')
    .attr('text-anchor', 'middle')
    .attr('dominant-baseline', 'central')
    .attr('y', 0)
    .style('font-size', '14px')
    .style('font-weight', '700')
    .style('fill', '#1e293b')
    .style('pointer-events', 'none')
    .text((d) => d.data.name);

  // Beside node: Value, h, bf (offset to the right of circle)
  const labelOffset = 38;
  node
    .append('g')
    .attr('class', 'node-meta')
    .attr('transform', `translate(${labelOffset}, 0)`)
    .each(function (d) {
      const meta = d3.select(this);
      meta
        .append('text')
        .attr('y', -14)
        .style('font-size', '11px')
        .style('fill', '#1e293b')
        .style('font-weight', '600')
        .text(`Value: ${d.data.name}`);
      meta
        .append('text')
        .attr('y', 0)
        .style('font-size', '11px')
        .style('fill', '#64748b')
        .style('font-family', 'var(--font-mono)')
        .text(`h = ${d.data.height}`);
      meta
        .append('text')
        .attr('y', 14)
        .style('font-size', '11px')
        .style('fill', '#64748b')
        .style('font-family', 'var(--font-mono)')
        .text(`bf = ${d.data.balanceFactor}`);
    });

  // Clear highlight sets after a short delay (so animation is visible)
  setTimeout(() => {
    lastInsertedValues.clear();
    rotationHighlightValues.clear();
  }, 800);

  updateInfoPanel();
}

function updateInfoPanel() {
  treeHeightEl.textContent = tree.getTreeHeight();
  if (tree.root) {
    const ino = tree.inorder();
    const pre = tree.preorder();
    const pos = tree.postorder();
    inorderEl.textContent = ino.length ? ino.join(', ') : '—';
    preorderEl.textContent = pre.length ? pre.join(', ') : '—';
    postorderEl.textContent = pos.length ? pos.join(', ') : '—';
  } else {
    inorderEl.textContent = '—';
    preorderEl.textContent = '—';
    postorderEl.textContent = '—';
  }
}

function setStepMessage(text, highlight = false) {
  stepMessage.textContent = text || 'Insert or delete to see rebalancing steps.';
  stepPanel.classList.toggle('highlight', !!highlight);
}

function setLastRotation(text) {
  lastRotationEl.textContent = text || '—';
}

function handleInsert() {
  const raw = numberInput.value;
  const numbers = parseNumbers(raw);
  if (numbers.length === 0) {
    numberInput.placeholder = 'Enter numbers, e.g. 50, 25, 75';
    numberInput.focus();
    return;
  }

  lastInsertedValues = new Set(numbers);
  rotationHighlightValues = new Set();
  const rotations = tree.insertMany(numbers);

  if (rotations.length > 0) {
    const last = rotations[rotations.length - 1];
    if (last.affectedValues) rotationHighlightValues = new Set(last.affectedValues);
    setStepMessage(last.stepMessage || `Rotation: ${last.type}`, true);
    setLastRotation(`${last.type} at node ${last.nodeValue}`);
  } else {
    setStepMessage(numbers.length === 1 ? `Inserted ${numbers[0]}. Tree is balanced.` : `Inserted ${numbers.length} values.`, false);
    setLastRotation(lastRotationEl.textContent);
  }

  renderTree();
  numberInput.value = '';
  numberInput.placeholder = 'e.g. 50, 25, 75, 10, 30';
}

function handleDelete() {
  const raw = deleteInput.value.trim();
  if (raw === '') return;
  const num = Number(raw);
  if (Number.isNaN(num)) {
    deleteInput.value = '';
    deleteInput.placeholder = 'Enter a number to delete';
    return;
  }

  lastInsertedValues.clear();
  rotationHighlightValues = new Set();
  const rotations = tree.delete(num);

  if (rotations.length > 0) {
    const last = rotations[rotations.length - 1];
    if (last.affectedValues) rotationHighlightValues = new Set(last.affectedValues);
    setStepMessage(last.stepMessage || `Rotation: ${last.type} after delete`, true);
    setLastRotation(`${last.type} at node ${last.nodeValue}`);
  } else {
    setStepMessage(`Deleted ${num}.`, false);
    setLastRotation(lastRotationEl.textContent);
  }

  renderTree();
  deleteInput.value = '';
  deleteInput.placeholder = 'Value to delete';
}

function handleReset() {
  tree.root = null;
  tree.rotationLog = [];
  lastInsertedValues = new Set();
  rotationHighlightValues = new Set();
  hasRenderedTree = false;
  setStepMessage('Tree reset. Insert numbers to build a new AVL tree.', false);
  setLastRotation('—');
  renderTree();
}

insertBtn.addEventListener('click', handleInsert);
deleteBtn.addEventListener('click', handleDelete);
resetBtn.addEventListener('click', handleReset);

numberInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleInsert();
});

deleteInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleDelete();
});

// Initial state
updateInfoPanel();
setStepMessage('Insert or delete to see rebalancing steps.');
