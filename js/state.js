/**
 * Finite state machine for managing game lifecycle states:
 * menu -> playing <-> paused -> victory / gameover
 */
(function () {
  const GAME_STATES = Object.freeze({
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    VICTORY: "victory",
    GAME_OVER: "gameover",
  });

  const VALID_TRANSITIONS = Object.freeze({
    [GAME_STATES.MENU]: new Set([GAME_STATES.PLAYING]),
    [GAME_STATES.PLAYING]: new Set([
      GAME_STATES.PAUSED,
      GAME_STATES.VICTORY,
      GAME_STATES.GAME_OVER,
      GAME_STATES.MENU,
    ]),
    [GAME_STATES.PAUSED]: new Set([GAME_STATES.PLAYING, GAME_STATES.MENU]),
    [GAME_STATES.VICTORY]: new Set([GAME_STATES.PLAYING, GAME_STATES.MENU]),
    [GAME_STATES.GAME_OVER]: new Set([GAME_STATES.PLAYING, GAME_STATES.MENU]),
  });

  class GameStateManager {
    /**
     * @param {string} [initialState=GAME_STATES.MENU]
     */
    constructor(initialState = GAME_STATES.MENU) {
      if (!VALID_TRANSITIONS[initialState]) {
        throw new Error(`Invalid initial game state: "${initialState}"`);
      }

      this.currentState = initialState;
      this.previousState = null; // Tracks last active state
      this.payload = {};
      this._listeners = new Set();
      this._enterHandlers = new Map();
      this._exitHandlers = new Map();
    }

    is(state) {
      return this.currentState === state;
    }

    canTransition(nextState) {
      if (nextState === this.currentState) return false;
      const allowed = VALID_TRANSITIONS[this.currentState];
      return Boolean(allowed && allowed.has(nextState));
    }

    /**
     * Transitions to nextState if valid, invoking exit, enter, and change listeners.
     * @param {string} nextState
     * @param {Object} [payload={}]
     * @returns {boolean} True if transition succeeded
     */
    transition(nextState, payload = {}) {
      if (!this.canTransition(nextState)) {
        return false;
      }

      const prev = this.currentState;
      const exitSet = this._exitHandlers.get(prev);
      if (exitSet) {
        for (const fn of exitSet) fn(nextState, prev, payload);
      }

      this.previousState = prev;
      this.currentState = nextState;
      this.payload = payload || {};

      const enterSet = this._enterHandlers.get(nextState);
      if (enterSet) {
        for (const fn of enterSet) fn(prev, nextState, this.payload);
      }

      for (const listener of this._listeners) {
        listener(nextState, prev, this.payload);
      }

      return true;
    }

    onEnter(state, handler) {
      if (!this._enterHandlers.has(state)) {
        this._enterHandlers.set(state, new Set());
      }
      this._enterHandlers.get(state).add(handler);
      return () => this._enterHandlers.get(state).delete(handler);
    }

    onExit(state, handler) {
      if (!this._exitHandlers.has(state)) {
        this._exitHandlers.set(state, new Set());
      }
      this._exitHandlers.get(state).add(handler);
      return () => this._exitHandlers.get(state).delete(handler);
    }

    onChange(listener) {
      this._listeners.add(listener);
      return () => this._listeners.delete(listener);
    }
  }

  window.GAME_STATES = GAME_STATES;
  window.GameStateManager = GameStateManager;
})();
