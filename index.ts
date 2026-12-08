// Must load first: iOS can start the app in the background only to handle a
// silent family refresh push, and the task has to be defined by then.
import './src/family/backgroundRefreshTask';
import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
