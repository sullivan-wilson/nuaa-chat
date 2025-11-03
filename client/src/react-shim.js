// src/react-shim.js
import * as React from 'react';

// 为 react-markdown 提供兼容的 jsx-runtime
export const jsx = React.createElement;
export const jsxs = React.createElement;
export const Fragment = React.Fragment;