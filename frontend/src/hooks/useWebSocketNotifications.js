// useWebSocketNotifications.js - Custom hook for handling WebSocket notifications
import { useEffect, useCallback } from 'react';
import { toast } from 'sonner';

/**
 * Custom hook to handle WebSocket messages and convert them to notifications
 * @param {Object} options - Configuration options
 * @param {Object} options.wsMessage - Last WebSocket message
 * @param {Function} options.addNotification - Function to add notification to state
 * @param {Function} options.loadAllData - Function to reload data after updates
 * @param {Function} options.onClientAction - Callback for client actions (e.g., navigate to client)
 */
export function useWebSocketNotifications({
  wsMessage,
  addNotification,
  loadAllData,
  onClientAction
}) {
  
  const handleWebSocketMessage = useCallback((message) => {
    if (!message) return;

    const timestamp = new Date().toISOString();

    switch (message.type) {
      case 'connected':
        console.log('WebSocket connected:', message.message);
        break;

      case 'new_message':
        // New WhatsApp/SMS message received
        addNotification?.({
          id: `msg-${Date.now()}`,
          type: 'message',
          title: 'New Message',
          message: message.data?.preview || 'You have a new message',
          timestamp,
          read: false,
          action: message.data?.client_id ? {
            type: 'view_client',
            clientId: message.data.client_id,
          } : null
        });
        toast.info('New message received', {
          description: message.data?.preview?.substring(0, 50) || 'Check your messages'
        });
        loadAllData?.();
        break;

      case 'content_submitted':
        // Client submitted content for approval
        addNotification?.({
          id: `content-${Date.now()}`,
          type: 'content',
          title: 'Content Submitted',
          message: message.data?.title || 'New content needs approval',
          timestamp,
          read: false,
          action: message.data?.content_id ? {
            type: 'view_content',
            contentId: message.data.content_id,
          } : null
        });
        toast.info('New content submitted', {
          description: 'A client has submitted content for your review'
        });
        loadAllData?.();
        break;

      case 'payment_received':
        // Payment received from client
        addNotification?.({
          id: `payment-${Date.now()}`,
          type: 'payment',
          title: 'Payment Received',
          message: `$${message.data?.amount || '0'} from ${message.data?.client || 'client'}`,
          timestamp,
          read: false,
          action: message.data?.invoice_id ? {
            type: 'view_invoice',
            invoiceId: message.data.invoice_id,
          } : null
        });
        toast.success('Payment received!', {
          description: `$${message.data?.amount || '0'} from ${message.data?.client || 'a client'}`
        });
        loadAllData?.();
        break;

      case 'client_action':
        // Generic client action (login, profile update, etc.)
        addNotification?.({
          id: `action-${Date.now()}`,
          type: 'info',
          title: 'Client Activity',
          message: message.data?.message || 'A client performed an action',
          timestamp,
          read: false,
          action: message.data?.client_id ? {
            type: 'view_client',
            clientId: message.data.client_id,
          } : null
        });
        break;

      case 'notification':
        // Generic notification from server
        addNotification?.({
          id: `notif-${Date.now()}`,
          type: message.data?.type || 'info',
          title: message.data?.title || 'Notification',
          message: message.data?.message || '',
          timestamp,
          read: false,
          action: message.data?.action || null
        });
        if (message.data?.showToast !== false) {
          toast(message.data?.title || 'Notification', {
            description: message.data?.message
          });
        }
        break;

      case 'data_update':
        // Data was updated, reload
        loadAllData?.();
        break;

      case 'pong':
      case 'ping':
        // Ignore ping/pong messages
        break;

      default:
        console.log('Unknown WebSocket message type:', message.type);
    }
  }, [addNotification, loadAllData]);

  // Process WebSocket messages
  useEffect(() => {
    if (wsMessage) {
      handleWebSocketMessage(wsMessage);
    }
  }, [wsMessage, handleWebSocketMessage]);

  return {
    handleWebSocketMessage
  };
}

export default useWebSocketNotifications;
