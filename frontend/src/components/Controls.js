import React from "react";

function Controls({ isRunning, onStart, onStop, canStart }) {
  return (
    <div className="controls">
      {!isRunning ? (
        <button
          className="btn btn-start"
          onClick={onStart}
          disabled={!canStart}
        >
          Start Conversation
        </button>
      ) : (
        <button className="btn btn-stop" onClick={onStop}>
          Stop
        </button>
      )}
    </div>
  );
}

export default Controls;
