/**
 * `tempest-react-native-sdk/ws` entry.
 */
export { createWebSocket } from '../services/ws/createWebSocket';
export { WebSocketOpenError, type WebSocketOpenErrorCode } from '../services/ws/errors';
export {
  HEARTBEAT_CLOSE_CODE,
  isRejectionCloseCode,
  type WebSocketLostReason,
} from '../services/ws/resilience';
export {
  type CreateWebSocketOptions,
  type WebSocketController,
  type WebSocketMessage,
  type WebSocketPayload,
  type WebSocketStatus,
} from '../services/ws/types';

export {
  useWebSocket,
  type UseWebSocketOptions,
  type UseWebSocketResult,
} from '../shared/hooks/useWebSocket';
