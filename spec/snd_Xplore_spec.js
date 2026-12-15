/*!
  Test specification for snd_Xplore
*/
describe('snd_Xplore', function () {

  if (typeof snd_Xplore !== 'function') {
    fail('snd_Xplore was not found.');
  }

  describe('ObjectReporter', function () {
    beforeEach(function () {
      this.reporter = new snd_Xplore.ObjectReporter();
    });

    it('can return the report object', function () {
      expect(this.reporter.report).toBeDefined();
      expect(this.reporter.getReport()).toBe(this.reporter.report);
    });

    it('has a begin method for starting the reporter', function () {
      this.reporter.begin({
        type: 'begin#type',
        value: 'begin#value',
        string: 'begin#string'
      });
      var report = this.reporter.report;
      expect(report.status).toBe('started');
      expect(report.type).toBe('begin#type');
      expect(report.value).toBe('begin#value');
      expect(report.string).toBe('begin#string');
    });

    it('has a result method for capturing results', function () {
      var obj = {};
      this.reporter.result(obj);
      expect(this.reporter.report.results).toContain(obj);
    });

    it('has a complete method for finishing the reporter', function () {
      this.reporter.complete();
      expect(this.reporter.report.status).toBe('finished');
    });
  });

  describe('PrintReporter', function () {
    it('prints the object, its properties and a completion line', function () {
      // The reporter prints with gs.debug, which cannot be read back, so watch its print method.
      var print = spyOn(snd_Xplore.PrintReporter.prototype, 'print');

      new snd_Xplore().xplore({foo: 'bar'});

      // The number of lines depends on the platform: it adds replaceAll to
      // every string, and Xplore reports that as a property of foo.
      expect(print.calls.count()).toBeGreaterThan(2);
      expect(print.calls.first().args[0]).toContain('Xplore:');
      expect(print.calls.argsFor(1)[0]).toContain('foo');
      expect(print.calls.mostRecent().args[0]).toBe('Complete.');
    });
  });

  describe('PrettyPrinter', function () {
    beforeEach(function () {
      this.printer = new snd_Xplore.PrettyPrinter();
    });

    it('puts quotes around a string', function () {
      expect(this.printer.String('bar')).toBe('"bar"');
    });

    it('leaves the quotes off when asked', function () {
      this.printer.noQuotes(true);
      expect(this.printer.String('bar')).toBe('bar');
    });

    it('does not quote an object type such as [object Object]', function () {
      expect(this.printer.String('[object Object]')).toBe('[object Object]');
    });

    it('prints booleans and numbers as text', function () {
      expect(this.printer.Boolean(true)).toBe('true');
      expect(this.printer.Boolean(false)).toBe('false');
      expect(this.printer.Number(5)).toBe('5');
    });
  });

  describe('Xplore utilities and helpers', function () {
    describe('dotwalk', function () {
      it('can be used for navigating objects from paths, i.e. the Xplore breadcrumb', function () {
        var obj = {
          child: {
            text: 'foo'
          }
        };
        expect(typeof snd_Xplore.dotwalk).toBe('function');
        expect(snd_Xplore.dotwalk(obj, 'child.text')).toBe('foo');
      });
    });

    describe('getLogs', function () {
      gs.debug('__debug__', 'snd_Xplore_spec');
      gs.info('__info__', 'snd_Xplore_spec');
      gs.warn('__warn__', 'snd_Xplore_spec');
      gs.error('__error__', 'snd_Xplore_spec');
      gs.sleep(100); // allow the database write to work

      var logs = snd_Xplore.getLogs();

      it('can retrieve logs that occured in the current minute', function () {
        expect(logs.length).toBeGreaterThan(1);
      });

      describe('log properties', function () {
        it('each log has a created property', function () {
          expect(logs[0].created).toBeTruthy();
        });

        it('each log has a level property', function () {
          expect(logs[0].level).toBeTruthy();
        });

        it('each log has a message property', function () {
          expect(logs[0].message).toBeTruthy();
        });

        it('each log has a source property', function () {
          expect(logs[0].source).toBeTruthy();
        });
      });

      describe('logs retrieved', function () {
        var log_messages = [];
        for (var i = 0; i < logs.length; i++) {
          log_messages.push(logs[i].message);
        }

        it('does not get debug logs', function () {
          expect(log_messages).not.toContain('__debug__');
        });

        it('does not get info logs', function () {
          expect(log_messages).not.toContain('__info__');
        });

        it('does get warning logs', function () {
          expect(log_messages).toContain('__warn__');
        });

        it('does get error logs', function () {
          expect(log_messages).toContain('__error__');
        });
      });
    });

    describe('getOutputMessages', function () {

      /**
       * Check that a message ends with some text. getOutputMessages puts the
       * date in front of every message, so the text cannot be compared exactly.
       *
       * @param {string} message - The message from getOutputMessages.
       * @param {string} text - The text the message was created with.
       * @returns {boolean}
       */
      function endsWith(message, text) {
        message = '' + message;
        return message.length >= text.length &&
            message.indexOf(text, message.length - text.length) !== -1;
      }

      /**
       * Get the messages of the given types, in the order they were captured.
       *
       * @param {Object[]} messages - The messages from getOutputMessages.
       * @param {string[]} types - The types to keep, e.g. ['info', 'error'].
       * @returns {Object[]}
       */
      function ofType(messages, types) {
        var ret = [];
        for (var i = 0; i < messages.length; i++) {
          if (types.indexOf('' + messages[i].type) > -1) {
            ret.push(messages[i]);
          }
        }
        return ret;
      }

      /**
       * Mark the current spec as pending if this session does not keep the
       * messages from gs.addInfoMessage. A runner that works in a background
       * session drops them, so there is nothing to capture.
       */
      function needsSessionMessages() {
        var kept;
        gs.addInfoMessage('snd_Xplore_spec');
        kept = gs.getInfoMessages().toArray().length > 0;
        gs.flushMessages();
        if (!kept) {
          pending('This session does not keep gs.addInfoMessage messages.');
        }
      }

      beforeEach(function () {
        // getOutputMessages flushes the platform's messages but never empties
        // the logs Xplore captured itself, so start each spec without either.
        snd_Xplore._gslogs = [];
        snd_Xplore.getOutputMessages();
      });

      it('can capture gs.addInfoMessage and gs.addErrorMessage', function () {
        needsSessionMessages();

        gs.addInfoMessage('Testing Xplore');
        gs.addErrorMessage('Testing Xplore');

        var messages = snd_Xplore.getOutputMessages();
        var info = ofType(messages, ['info']);
        var error = ofType(messages, ['error']);

        expect(info.length).toBe(1);
        expect(error.length).toBe(1);
        expect(endsWith(info[0].message, 'Testing Xplore')).toBe(true);
        expect(endsWith(error[0].message, 'Testing Xplore')).toBe(true);
      });

      it('flushes the messages once they have been captured', function () {
        needsSessionMessages();

        gs.addInfoMessage('Testing Xplore');

        expect(snd_Xplore.getOutputMessages().length).toBeGreaterThan(0);
        expect(snd_Xplore.getOutputMessages().length).toBe(0);
      });

      it('can capture the log calls that Xplore swaps into a script', function () {
        // With "fix gs logging" on, gs.print, gs.info and the rest in the
        // user's script are replaced with these before the script runs.
        var expected = [
          ['-1', 'print Xplore'],
          ['-1', 'log Xplore'],
          ['-1', 'debug Xplore'],
          ['0', 'info Xplore'],
          ['1', 'warn Xplore'],
          ['2', 'error Xplore']
        ];
        var logs, i;

        snd_Xplore.gsprint('print Xplore');
        snd_Xplore.gslog('log Xplore', 'snd_Xplore_spec');
        snd_Xplore.gsdebug('debug {0}', 'Xplore');
        snd_Xplore.gsinfo('info {0}', 'Xplore');
        snd_Xplore.gswarn('warn {0}', 'Xplore');
        snd_Xplore.gserror('error {0}', 'Xplore');

        logs = ofType(snd_Xplore.getOutputMessages(), ['-1', '0', '1', '2']);

        expect(logs.length).toBe(expected.length);
        for (i = 0; i < expected.length && i < logs.length; i++) {
          expect(logs[i].type).toBe(expected[i][0]);
          expect(endsWith(logs[i].message, expected[i][1])).toBe(true);
        }
      });

    });
  });

  describe('xplore', function () {
    it('has an object reporter', function () {

      var xplore = new snd_Xplore();
      xplore.xplore({foo: 'bar'}, 'snd_Xplore.ObjectReporter');

      var result = xplore.reporter.getReport();
      expect(typeof result).toBe('object');
      expect(result.results.length).toBe(1);

    });
  });

});