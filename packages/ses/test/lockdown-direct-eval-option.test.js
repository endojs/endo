import '../index.js';
import test from 'ava';

lockdown({ __rejectSomeDirectEvalExpressions__: false });

test('lockdown configures direct eval rejection', t => {
  const compartment = new Compartment();

  t.notThrows(() => compartment.evaluate(`eval('1 + 1')`));
  t.throws(
    () =>
      compartment.evaluate(`eval('1 + 1')`, {
        __rejectSomeDirectEvalExpressions__: true,
      }),
    { instanceOf: SyntaxError },
  );
});

test('nested compartments inherit the lockdown option', t => {
  const compartment = new Compartment();
  const nestedCompartment = compartment.evaluate('new Compartment()');

  t.notThrows(() => nestedCompartment.evaluate(`eval('1 + 1')`));
});
