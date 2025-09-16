import React, { Component, useState, useEffect, useCallback } from 'react';
const MyComponent = props => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    document.title = `You clicked ${count} times`;
  }, []);
  const handleClick = useCallback(() => {
    setCount(count + 1);
  }, []);
  return <div>
        <p>You clicked {count} times</p>
        <button onClick={handleClick}>
          Click me
        </button>
      </div>;
};
export default MyComponent;