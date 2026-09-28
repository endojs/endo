import test from 'ava';
import harden from '@endo/harden';

import { E as TypeE } from '../src/E2.js';
import { makeAsyncClient } from '../src/async-client.js';
import {
  localAsyncHandler,
  makeAsyncHandler,
} from '../src/async-handler.js';
import { makeAsyncReflect } from '../src/async-reflect.js';

const E = makeAsyncClient();

const nextTurn = () => new Promise(resolve => setImmediate(resolve));

// Type assertions below document the intended behavior of the typedefs in
// src/E2.js. They are compiler checks for the fluent proxy surface, not runtime
// AVA coverage.
async () => {
  /** @type {Map<number, 'abc' | undefined>} */
  const m = new Map();

  /** @type {null | (() => 'hello')} */
  const fnum = Math.random() < 0.5 ? null : () => 'hello';
  /** @satisfies {string | undefined} */ (
    await TypeE(Math).min(3, 2).then.Optional.toString()
  );
  /** @satisfies {void} */ (await TypeE.SendOnly(m).set(9, 'abc'));
  /** @satisfies {string | undefined} */ (
    await TypeE.Optional(2345).toFixed().charAt(3)
  );
  /** @satisfies {'hello' | undefined} */ (
    await TypeE({ abc: fnum }).abc.then.Optional()
  );
  // @ts-expect-error expression is not callable
  await TypeE({ abc: fnum }).abc();
  /** @satisfies {void} */ (await TypeE.SendOnly(2).toFixed().at(-1));
  {
    const v5This = TypeE(2);
    /** @satisfies {string} */ (await v5This.toExponential());
    const v5Fn = v5This.toExponential;
    // @ts-expect-error void not assignable to type...
    await v5Fn();
    const fakeThis = {
      toExponential: v5Fn,
    };
    // @ts-expect-error the this context of type...
    await fakeThis.toExponential();
  }
  // @ts-expect-error no inherited toString.
  await TypeE(null).toString();
  /** @satisfies {number | undefined} */ (await TypeE.Optional(fnum)().length);
};

test('makeAsyncClient creates the E2 surface without mutating Proxy', t => {
  t.false('async' in Proxy);
  t.is(typeof E, 'function');
  t.false('Once' in E);
  t.is(typeof E.Send, 'function');
  t.is(typeof E.SendOnly, 'function');
  t.is(typeof E.Optional, 'function');

  const node = E({ value: 1 });
  t.is(typeof node.then, 'function');
  t.false('Once' in node.then);
  t.is(typeof node.then.Send, 'function');
  t.is(typeof node.then.SendOnly, 'function');
  t.is(typeof node.then.Optional, 'function');
  t.is(typeof node.then.Meta, 'function');
});

test('E2 client defers thenable and property access', async t => {
  let readThen = false;
  const thenable = {
    get then() {
      readThen = true;
      return resolve => resolve('settled');
    },
  };

  const settledP = E(thenable);
  t.false(readThen);
  await nextTurn();
  t.is(await settledP, 'settled');
  t.true(readThen);

  let readProp = false;
  const obj = {
    get prop() {
      readProp = true;
      return 123;
    },
  };

  const propP = E(obj).prop;
  t.false(readProp);
  t.is(await propP, 123);
  t.true(readProp);
});

test('E2 records property names lazily until get or method call is observed', async t => {
  const events = [];
  const obj = {
    get prop() {
      events.push('get prop');
      return 'value';
    },
    method(arg) {
      events.push(['call method', arg, this]);
      return 'result';
    },
  };

  const propNode = E(obj).prop;
  t.deepEqual(events, []);
  const propValue = await propNode;
  t.is(propValue, 'value');
  t.deepEqual(events, ['get prop']);

  events.length = 0;
  const methodNode = E(obj).method('arg');
  t.deepEqual(events, []);
  t.is(await methodNode, 'result');
  t.deepEqual(events, [['call method', 'arg', obj]]);
});

test('E2 default rejects pipelining past one property', async t => {
  const obj = {
    prop1: {
      prop2: 'value',
    },
  };

  await t.throwsAsync(() => E(obj).prop1.prop2, {
    instanceOf: TypeError,
    message: /^Cannot pipeline further/,
  });
});

test('E2 Send lazy property cache is one property deep', async t => {
  const events = [];
  const obj = {
    get prop1() {
      events.push('get prop1');
      return {
        get prop2() {
          events.push('get prop2');
          return 'value';
        },
      };
    },
  };

  const prop1Node = E.Send(obj).prop1;
  t.deepEqual(events, []);

  const prop2Node = prop1Node.prop2;
  t.deepEqual(events, []);

  await nextTurn();
  t.deepEqual(events, ['get prop1']);

  const prop2Value = await prop2Node;
  t.is(prop2Value, 'value');
  t.deepEqual(events, ['get prop1', 'get prop2']);
});

test('E2 default gets, applies, and invokes one step', async t => {
  const obj = {
    name: 'buddy',
    value: 123,
    hello(greeting) {
      return `${greeting}, ${this.name}!`;
    },
  };

  await nextTurn();
  t.is(await E(obj).value, 123);
  t.is(await E(n => n * 2)(21), 42);
  t.is(await E(obj).hello('Hello'), 'Hello, buddy!');
});

test('E2 default method proxies reject wrong receivers', async t => {
  const obj = {
    value: 3,
    double() {
      return this.value * 2;
    },
  };
  const node = E(obj);
  const double = node.double;

  await t.throwsAsync(() => double(), { instanceOf: TypeError });
  await t.throwsAsync(() => Reflect.apply(double, obj, []), {
    instanceOf: TypeError,
    message: /Unexpected thisArg/,
  });
  await t.throwsAsync(() => double.call(obj), {
    instanceOf: TypeError,
    message: /^Cannot pipeline further/,
  });
  t.is(await node.double(), 6);
});

test('E2 direct function proxies reject a supplied receiver', async t => {
  let called = false;
  const node = E(
    /** @this {unknown} */
    function checkReceiver() {
      called = true;
      return this;
    },
  );

  await t.throwsAsync(() => Reflect.apply(node, { unexpected: true }, []), {
    instanceOf: TypeError,
    message: /Unexpected thisArg/,
  });
  t.false(called);
  t.is(await node(), undefined);
  t.true(called);
});

test('E2 default operation failures follow normal JavaScript errors', async t => {
  await t.throwsAsync(() => E({}).missing(), { instanceOf: TypeError });
  await t.throwsAsync(() => E(3)(), { instanceOf: TypeError });
  await t.throwsAsync(() => E({ value: 3 }).value(), {
    instanceOf: TypeError,
  });
});

test('E2 Send chains explicitly', async t => {
  const obj = {
    a: {
      b: {
        c(n) {
          return n * 3;
        },
      },
    },
  };

  await nextTurn();
  t.is(await E.Send(obj).a.b.c(7), 21);
  t.is(await E(obj).a.then.Send.b.c(8), 24);
});

test('E2 Send supports nested wrapping and propagates chain errors', async t => {
  const obj = {
    a: {
      b: 9,
    },
  };
  const nested = await E(E(obj).a).b;
  t.is(nested, 9);

  const reason = Error('boom');
  const throwing = {
    get a() {
      throw reason;
    },
  };
  const thrown = await t.throwsAsync(() => E.Send(throwing).a.b);
  t.is(thrown, reason);
});

test('E2 Optional short-circuits the remaining chain', async t => {
  await nextTurn();
  t.is(await E.Optional(null).a, undefined);
  t.is(await E.Optional(undefined).a, undefined);
  t.is(await E.Optional(undefined).then.Optional.a, undefined);
  t.is(await E.Optional(null).a.b(), undefined);
  t.is(await E.Optional(undefined).a.b(), undefined);
  t.is(await E.Optional(undefined).then.Optional.a.b(), undefined);

  const obj = {
    a: {
      b() {
        return 'present';
      },
    },
  };
  t.is(await E.Optional(obj).a.b(), 'present');
});

test('E2 Optional mirrors per-step optional chaining', async t => {
  const present = {
    method() {
      return {
        toString() {
          return 'done';
        },
      };
    },
  };
  const presentResult = await E(present)
    .then.Optional.method.then.Optional()
    .then.Optional.toString();
  t.is(presentResult, 'done');

  t.is(
    await E(null).then.Optional.method.then.Optional().then.Optional.toString(),
    undefined,
  );
  t.is(
    await E({ method: undefined })
      .then.Optional.method.then.Optional('ignored')
      .then.Optional.toString(),
    undefined,
  );
  t.is(
    await E({ method: () => null })
      .then.Optional.method.then.Optional()
      .then.Optional.toString(),
    undefined,
  );
});

test('E2 Optional preserves SendOnly mode', async t => {
  let readValue = false;
  const target = {
    get value() {
      readValue = true;
      throw Error('suppressed');
    },
  };

  const result = await E.SendOnly(target).then.Optional.value;
  t.is(result, undefined);
  await nextTurn();
  t.true(readValue);
});

test('E2 optional SendOnly call acknowledges queueing before method completion', async t => {
  /** @type {(value: string) => void} */
  let finish = () => t.fail('completion resolver was not installed');
  const pending = new Promise(resolve => {
    finish = resolve;
  });
  let called = false;
  const target = {
    method() {
      called = true;
      return pending;
    },
  };

  const queued = E.SendOnly(target).then.Optional.method.then.Optional();
  const value = await queued;
  t.is(value, undefined);
  await nextTurn();
  t.true(called);
  finish('done');
});

test('E2 client delegates gets, applies, and invokes to Reflect.async', async t => {
  const underlying = makeAsyncReflect();
  const calls = [];
  const asyncReflect = {
    ...underlying,
    get(...args) {
      calls.push('get');
      return Reflect.apply(underlying.get, underlying, args);
    },
    apply(...args) {
      calls.push('apply');
      return Reflect.apply(underlying.apply, underlying, args);
    },
    invoke(...args) {
      calls.push('invoke');
      return Reflect.apply(underlying.invoke, underlying, args);
    },
  };
  const client = makeAsyncClient(Promise, asyncReflect);
  const target = {
    value: 2,
    method() {
      return 3;
    },
  };

  const property = await client(target).value;
  t.is(property, 2);
  t.is(await client(() => 4)(), 4);
  t.is(await client(target).method(), 3);
  t.deepEqual(calls, ['get', 'apply', 'invoke']);
});

test('E2 preserves associated promise identity through Reflect.async', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const client = makeAsyncClient(
    Promise,
    makeAsyncReflect(Promise, handler),
  );
  let resolveTarget;
  const pending = new Promise(resolve => {
    resolveTarget = resolve;
  });
  const seen = [];
  asyncHandlers.set(
    pending,
    harden({
      get(target, key) {
        seen.push([target, key]);
        return harden(
          Promise.resolve(
            harden({ result: harden(Promise.resolve('pipelined')) }),
          ),
        );
      },
    }),
  );

  const resultP = client.Send(pending).value;
  setImmediate(() => resolveTarget({ value: 'settled' }));
  const result = await resultP;
  t.is(result, 'pipelined');
  t.deepEqual(seen, [[pending, 'value']]);
});

test('E2 invokes an associated promise method atomically', async t => {
  const asyncHandlers = new WeakMap();
  const client = makeAsyncClient(
    Promise,
    makeAsyncReflect(Promise, makeAsyncHandler(asyncHandlers)),
  );
  /** @type {(value: unknown) => void} */
  let resolveTarget = () => t.fail('resolveTarget was not initialized');
  const pending = new Promise(resolve => {
    resolveTarget = resolve;
  });
  asyncHandlers.set(
    pending,
    harden({
      invoke(target, thisArg, key, args) {
        t.is(target, pending);
        t.is(thisArg, pending);
        t.is(key, 'method');
        t.deepEqual(args, [3]);
        return harden(
          Promise.resolve(
            harden({ result: harden(Promise.resolve('invoked')) }),
          ),
        );
      },
    }),
  );

  const resultP = client.Send(pending).method(3);
  setImmediate(() => resolveTarget({ method: () => 'settled' }));
  const result = await resultP;
  t.is(result, 'invoked');
});

test('E2 Meta failure prevents associated-target dispatch', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const client = makeAsyncClient(
    Promise,
    makeAsyncReflect(Promise, handler),
  );
  const target = {};
  let dispatched = false;
  asyncHandlers.set(
    target,
    harden({
      get() {
        dispatched = true;
        return harden(
          Promise.resolve(harden({ result: harden(Promise.resolve(1)) })),
        );
      },
    }),
  );
  const reason = Error('bad metadata');

  const thrown = await t.throwsAsync(() =>
    client.Send(target).then.Meta(() => {
      throw reason;
    }).value,
  );
  t.is(thrown, reason);
  t.false(dispatched);
});

test('E2 associated SendOnly distinguishes queue and completion failures', async t => {
  const asyncHandlers = new WeakMap();
  const handler = makeAsyncHandler(asyncHandlers);
  const client = makeAsyncClient(
    Promise,
    makeAsyncReflect(Promise, handler),
  );
  const queueFailureTarget = {};
  const queueReason = Error('queue failed');
  asyncHandlers.set(
    queueFailureTarget,
    harden({
      get: () => Promise.reject(queueReason),
    }),
  );

  const queueThrown = await t.throwsAsync(() =>
    client.SendOnly(queueFailureTarget).value,
  );
  t.is(queueThrown, queueReason);

  const completionFailureTarget = {};
  const completionReason = Error('completion failed');
  /** @type {(reason: unknown) => void} */
  let rejectCompletion = () => t.fail('completion reject was not initialized');
  asyncHandlers.set(
    completionFailureTarget,
    harden({
      get() {
        const result = new Promise((_resolve, reject) => {
          rejectCompletion = reject;
        });
        return harden(Promise.resolve(harden({ result: harden(result) })));
      },
    }),
  );

  const queued = await client.SendOnly(completionFailureTarget).value;
  t.is(queued, undefined);
  rejectCompletion(completionReason);
  await nextTurn();
});

test('E2 static modes carry eventual options across reflect operations', async t => {
  const contexts = [];
  const receivedResults = [];
  const returnedResults = [];
  const handler = {
    ...localAsyncHandler,
    get(target, key, receiver, options) {
      contexts.push(options.senderContext);
      receivedResults.push(options.result);
      return localAsyncHandler.get(target, key, receiver, options);
    },
    apply(target, thisArg, args, options) {
      contexts.push(options.senderContext);
      return localAsyncHandler.apply(target, thisArg, args, options);
    },
    invoke(target, thisArg, key, args, options) {
      contexts.push(options.senderContext);
      return localAsyncHandler.invoke(target, thisArg, key, args, options);
    },
  };
  const underlying = makeAsyncReflect(Promise, handler);
  const asyncReflect = {
    ...underlying,
    get(...args) {
      const resultP = Reflect.apply(underlying.get, underlying, args);
      returnedResults.push(resultP);
      return resultP;
    },
  };
  const client = makeAsyncClient(Promise, asyncReflect);
  const senderContext = Object.create({ inherited: true });
  senderContext.requestId = { value: 'send' };
  const options = { senderContext };

  const defaultResult = await client({ a: 0 }, options).a;
  t.is(defaultResult, 0);
  const result = await client.Send({ a: { b: 1 } }, options).a.b;
  t.is(result, 1);
  t.is(await client.Optional({ a: 2 }, options).a, 2);
  t.is(await client.SendOnly({ a: 3 }, options).a, undefined);
  t.is(await client.Send(() => 4, options)(), 4);
  t.is(
    await client
      .Send(
        {
          method() {
            return 5;
          },
        },
        options,
      )
      .method(),
    5,
  );
  await nextTurn();
  t.is(contexts.length, 7);
  t.deepEqual(receivedResults, returnedResults);
  for (const context of contexts) {
    t.false('inherited' in context);
    t.deepEqual(context, { requestId: { value: 'send' } });
    t.true(Object.isFrozen(context));
  }

  await t.throwsAsync(
    () =>
      client.Send(
        { a: 4 },
        {
          result: Promise.resolve(),
          senderContext: {},
        },
      ).a,
    { instanceOf: TypeError, message: /result must be empty/ },
  );
});

test('E2 Meta updates immutable metadata for subsequent operations', async t => {
  const received = [];
  const handler = {
    ...localAsyncHandler,
    invoke(target, thisArg, key, args, options) {
      received.push({
        key,
        senderContext: options.senderContext,
        harden: options.harden,
        sendMode: options.sendMode,
      });
      return localAsyncHandler.invoke(
        target,
        thisArg,
        key,
        args,
        options,
      );
    },
  };
  const client = makeAsyncClient(
    Promise,
    makeAsyncReflect(Promise, handler),
  );
  const inheritedContext = Object.create({ inherited: true });
  inheritedContext.stage = 'initial';
  let updates = 0;
  const target = {
    first() {
      return {
        second() {
          return 'done';
        },
      };
    },
  };

  const resultP = client
    .Send(target, { senderContext: inheritedContext })
    .first()
    .then.Meta(oldOptions => {
      updates += 1;
      t.true(Object.isFrozen(oldOptions));
      t.true(Object.isFrozen(oldOptions.senderContext));
      t.false('inherited' in oldOptions.senderContext);
      t.deepEqual(oldOptions, {
        senderContext: { stage: 'initial' },
        harden: 'none',
      });
      return {
        senderContext: {
          ...oldOptions.senderContext,
          stage: 'updated',
        },
        harden: 'all',
      };
    })
    .second();

  t.is(updates, 0);
  const result = await resultP;
  t.is(result, 'done');
  t.is(updates, 1);
  t.deepEqual(received, [
    {
      key: 'first',
      senderContext: { stage: 'initial' },
      harden: 'none',
      sendMode: 'send',
    },
    {
      key: 'second',
      senderContext: { stage: 'updated' },
      harden: 'all',
      sendMode: 'send',
    },
  ]);
  t.true(Object.isFrozen(received[1].senderContext));
});

test('E2 Meta creates independent persistent branches', async t => {
  const contexts = [];
  const handler = {
    ...localAsyncHandler,
    get(target, key, receiver, options) {
      contexts.push(options.senderContext);
      return localAsyncHandler.get(target, key, receiver, options);
    },
  };
  const client = makeAsyncClient(
    Promise,
    makeAsyncReflect(Promise, handler),
  );
  const base = client.Send(
    { nested: { left: 1, right: 2 } },
    { senderContext: { branch: 'base' } },
  ).nested;
  const left = base.then.Meta(oldOptions => ({
    ...oldOptions,
    senderContext: { branch: 'left' },
  })).left;
  const right = base.then.Meta(oldOptions => ({
    ...oldOptions,
    senderContext: { branch: 'right' },
  })).right;

  const results = await Promise.all([left, right]);
  t.deepEqual(results, [1, 2]);
  t.deepEqual(contexts, [
    { branch: 'base' },
    { branch: 'left' },
    { branch: 'right' },
  ]);
});

test('E2 Meta updater failures reject only their branch', async t => {
  const reason = Error('metadata update failed');
  let called = false;
  const base = E.Send({ value: 1 });
  const failed = base.then.Meta(() => {
    called = true;
    throw reason;
  }).value;
  const unaffected = base.value;

  t.false(called);
  const thrown = await t.throwsAsync(() => failed);
  t.is(thrown, reason);
  t.true(called);
  t.is(await unaffected, 1);

  await t.throwsAsync(
    () =>
      E.Send({ value: 1 }).then.Meta(
        /** @type {any} */ (async oldOptions => oldOptions),
      ).value,
    { instanceOf: TypeError, message: /senderContext/ },
  );

  const sendOnlyReason = Error('send-only metadata update failed');
  const sendOnlyThrown = await t.throwsAsync(() =>
    E.SendOnly({ value: 1 }).then.Meta(() => {
      throw sendOnlyReason;
    }).value,
  );
  t.is(sendOnlyThrown, sendOnlyReason);
});

test('E2 Meta preserves SendOnly and Optional controls', async t => {
  const modes = [];
  const handler = {
    ...localAsyncHandler,
    get(target, key, receiver, options) {
      modes.push(options.sendMode);
      return localAsyncHandler.get(target, key, receiver, options);
    },
  };
  const client = makeAsyncClient(
    Promise,
    makeAsyncReflect(Promise, handler),
  );
  const update = oldOptions => ({
    ...oldOptions,
    senderContext: { updated: true },
  });

  const sendOnlyResult = await client.SendOnly({ value: 1 }).then.Meta(update)
    .value;
  t.is(sendOnlyResult, undefined);
  t.is(await client.Optional(null).then.Meta(update).missing.deep, undefined);
  await nextTurn();
  t.deepEqual(modes, ['sendOnly']);
});

test('E2 SendOnly resolves when queued and suppresses operation failures', async t => {
  let count = 0;
  /** @type {(value?: unknown) => void} */
  let resolveIncrDone;
  const incrDone = new Promise(resolve => {
    resolveIncrDone = resolve;
  });
  const counter = {
    async incr(n) {
      await nextTurn();
      count += n;
      resolveIncrDone();
      return count;
    },
  };

  const resultP = E.SendOnly(counter).incr(5);
  t.is(count, 0);
  const result = await resultP;
  t.is(result, undefined);
  t.is(count, 0);
  await incrDone;
  t.is(count, 5);

  t.is(await E.SendOnly(null).incr(1), undefined);
});

test('E2 SendOnly waits for the handler queue acknowledgement', async t => {
  /** @type {() => void} */
  let releaseQueue = () => t.fail('queue resolver was not installed');
  /** @type {(value: number) => void} */
  let finish = () => t.fail('completion resolver was not installed');
  const pending = new Promise(resolve => {
    finish = resolve;
  });
  const handler = {
    ...localAsyncHandler,
    invoke(...args) {
      return new Promise(resolve => {
        releaseQueue = () =>
          resolve(
            Reflect.apply(localAsyncHandler.invoke, localAsyncHandler, args),
          );
      });
    },
  };
  const client = makeAsyncClient(Promise, makeAsyncReflect(Promise, handler));
  let settled = false;
  const queued = client
    .SendOnly({ method: () => pending })
    .method()
    .then(() => {
      settled = true;
    });
  await new Promise(resolve => setImmediate(resolve));
  t.false(settled);
  releaseQueue();
  await queued;
  t.true(settled);
  finish(1);
});

test('E2 uses normal lookup for primitives and inherited properties', async t => {
  await nextTurn();
  t.is(await E(2345).toFixed(), '2345');
  t.is(await E('abc').charAt(1), 'b');
  t.is(await E({}).toString(), '[object Object]');
  await t.throwsAsync(() => E(null).toString(), {
    instanceOf: TypeError,
  });
});

test('E2 methods may update mutable receivers', async t => {
  const target = {
    count: 0,
    increment() {
      this.count += 1;
      return this.count;
    },
  };

  const result = await E(target).increment();
  t.is(result, 1);
  t.is(target.count, 1);
  t.false(Object.isFrozen(target));
});

test('E2 hardens arguments and results', async t => {
  const arg = { value: 1 };
  const result = { returned: true };
  const target = {
    echo(seenArg) {
      t.true(Object.isFrozen(seenArg));
      return result;
    },
    get result() {
      return result;
    },
  };

  const callResult = await E(target).echo(arg);
  t.is(callResult, result);
  t.true(Object.isFrozen(arg));
  t.true(Object.isFrozen(result));

  const propertyResult = await E(target).result;
  t.is(propertyResult, result);
  t.true(Object.isFrozen(propertyResult));
});

test('E2 hardens client and then-control surfaces', t => {
  t.true(Object.isFrozen(E));
  t.true(Object.isFrozen(E.Send));
  t.true(Object.isFrozen(E.SendOnly));
  t.true(Object.isFrozen(E.Optional));

  for (const key of ['Send', 'SendOnly', 'Optional']) {
    const descriptor = Object.getOwnPropertyDescriptor(E, key);
    t.like(descriptor, {
      configurable: false,
      enumerable: false,
      writable: false,
    });
  }

  const nodeThen = E({}).then;
  t.true(Object.isFrozen(nodeThen));
  for (const key of ['Send', 'SendOnly', 'Optional', 'Meta']) {
    const descriptor = Object.getOwnPropertyDescriptor(nodeThen, key);
    t.is(typeof descriptor?.get, 'function');
    t.false(descriptor?.enumerable);
    t.false(descriptor?.configurable);
  }

  t.false('Send' in Promise.resolve().then);
  t.false('SendOnly' in Promise.resolve().then);
  t.false('Optional' in Promise.resolve().then);
  t.false('Meta' in Promise.resolve().then);
  t.true(Object.isFrozen(nodeThen.Meta));
});
