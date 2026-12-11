module.exports = grammar({
  name: 'pirtm',

  rules: {
    // The main program is a sequence of statements
    source_file: $ => repeat($.statement),

    statement: $ => choice(
      $.predicate_decl,
      // other statements...
    ),

    // Prime Successor Predicate: prime_successor(A) -> B
    predicate_decl: $ => seq(
      'prime_successor',
      '(',
      field('antecedent', $.identifier),
      ')',
      '->',
      field('consequent', $.identifier),
      ';'
    ),

    identifier: $ => /[a-zA-Z_]\w*/
  }
});
