// The left-hand card: the rules in four lines and the controls, always on screen while a page is
// typed, so nobody has to remember them.

export function renderRulesCard(node) {
  node.innerHTML = `
    <h2>How to play</h2>
    <ol class="rule-list">
      <li><span class="rule-num">1</span><span><b>Type a word</b> of 3+ letters. <kbd>Enter</kbd> strikes it onto the page.</span></li>
      <li><span class="rule-num">2</span><span><b>Each letter wears its key</b> one notch <span class="mini-pips"><i></i><i></i><i class="spent"></i></span>. Out of notches, the key <span class="red-word">cracks</span> for good.</span></li>
      <li><span class="rule-num">3</span><span><b>Score = length × length.</b> <span class="gold-word">Gold key ×2.</span> Meet the line's <span class="red-word">red stamp ×2.</span></span></li>
      <li><span class="rule-num">4</span><span><b>Fill all 10 lines</b> and the page scores <b>×2</b>. Spend vowels wisely: RHYTHM needs none.</span></li>
    </ol>
    <div class="rules-controls"><kbd>A</kbd>–<kbd>Z</kbd> type · <kbd>⌫</kbd> erase · <kbd>Enter</kbd> strike · <kbd>Tab</kbd> hint · <kbd>?</kbd> rules · <kbd>Esc</kbd> menu · or click keys</div>`;
}
