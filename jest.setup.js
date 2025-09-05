global.fetch = jest.fn();

jest.mock('expo-secure-store', () => require('./src/__mocks__/expo-secure-store.js'));