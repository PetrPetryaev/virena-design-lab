// CHN Sync Bridge prepends const IDS = [...]. Rows are [root, layer, name, status, reason, master].
const source = [], missing = [], rows = [];
const controls = new Set([
  'Card', 'AccessPanel', 'BannerCard', 'ProfileCard', 'ProfileCardHeader', 'ProfileCardFooter', 'ProfileField',
  'ProfileSelect', 'SelectDemo', 'Toggle', 'Field', 'Input', 'Checkbox', 'Switch', 'RadioOptions',
  'MultilineField', 'FileUpload', 'DateField', 'DateInput', 'DateCalendar', 'DirectionSelector',
  'TreeLegMetrics', 'SegmentedTabs', 'DataTable', 'StatusChip', 'FactRow', 'MemberCard', 'ProductCard',
  'StatusCard', 'IdentityCard', 'MediaCard', 'FinanceWallet', 'FinanceIncome', 'FinanceInfo',
  'CheckoutOrderSummary', 'AccountOrderLabels', 'FilterChoiceGroup', 'LanguageSelector', 'QuantityControl',
  'Button', 'CabinetButton', 'ProfileButton', 'HeaderIconButton', 'ProfileIconButton', 'DSButton',
  'SidebarItem', 'ActionDropdown', 'FilterTrigger', 'ExpandingSearch', 'FilterForm', 'ToolbarFilters'
]);
const compositions = new Set(['CabinetShell', 'Facts', 'Metrics', 'OverviewFinances', 'Main Content', 'DialogContents']);
const visible = n => n.visible !== false && n.opacity !== 0;
async function visitSlotContents(instance, rootId) {
  // Screen-specific children live here, even when the outer card is a library instance.
  for (const slot of instance.children.filter(child => child.type === 'SLOT' && visible(child))) {
    for (const child of slot.children.filter(visible)) await visit(child, rootId);
  }
}
async function visit(n, rootId) {
  if (!visible(n)) return;
  const record = (status, reason, master = null) => rows.push([rootId, n.id, n.name, status, reason, master]);
  if (n.type === 'INSTANCE') {
    const master = await n.getMainComponentAsync();
    record(master ? 'linked' : 'candidate', master ? 'instance' : 'missing main component', master?.id ?? null);
    await visitSlotContents(n, rootId);
    return;
  }
  if (!n.children) return;
  const children = n.children.filter(visible);
  if (children.length === 1 && children[0].type === 'INSTANCE') {
    const master = await children[0].getMainComponentAsync();
    record(master ? 'wrapped' : 'candidate', master ? 'instance inside host' : 'missing main component', master?.id ?? null);
    rows.push([rootId, children[0].id, children[0].name, master ? 'linked' : 'candidate',
               master ? 'instance' : 'missing main component', master?.id ?? null]);
    await visitSlotContents(children[0], rootId);
    return;
  }
  const terms = children.filter(c => c.name === 'Definition Term');
  const values = children.filter(c => c.name === 'Definition Description');
  if (terms.length && values.length) {
    const pair = terms.length === 1 && values.length === 1 && children.length === 2;
    record(pair ? 'candidate' : 'structural', pair ? 'label/value pair' : 'definition list containing several cells');
  } else if (controls.has(n.name) || /^Button - /.test(n.name)) {
    record('candidate', 'named component with local contents');
  } else if (children.length === 1 && children[0].type === 'TEXT' &&
             n.height <= 36 && typeof n.cornerRadius === 'number' && n.cornerRadius > 0 && n.paddingLeft > 0 &&
             Array.isArray(n.fills) && n.fills.some(p => p.visible !== false && p.opacity !== 0)) {
    record('candidate', 'label on a compact rounded surface');
  } else if (compositions.has(n.name)) {
    record('structural', 'page or list composition');
  }
  for (const child of children) await visit(child, rootId);
}
for (const id of IDS) {
  const root = await figma.getNodeByIdAsync(id);
  if (!root) { missing.push(id); continue; }
  source.push(id);
  for (const child of root.children ?? []) await visit(child, id);
}
return {source, missing, rows};
