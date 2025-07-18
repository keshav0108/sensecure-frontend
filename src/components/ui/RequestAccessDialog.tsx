import React from 'react';
import { Button } from './button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog';
import { DocumentService } from '../../services/documentService';

interface RequestAccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  documentId: string;
  documentName: string;
  onRequestSent: () => void;
}

const documentService = new DocumentService();

export const RequestAccessDialog: React.FC<RequestAccessDialogProps> = ({
  isOpen,
  onClose,
  documentId,
  documentName,
  onRequestSent
}) => {
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleRequestAccess = async () => {
    try {
      setIsLoading(true);
      setError(null);
      await documentService.requestAccess(documentId);
      onRequestSent();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request access');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-white">
        <DialogHeader>
          <DialogTitle>Request Access</DialogTitle>
          <DialogDescription>
            You don't have access to "{documentName}". Would you like to request access?
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div className="text-red-500 text-sm">{error}</div>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRequestAccess}
            disabled={isLoading}
          >
            {isLoading ? 'Requesting...' : 'Request Access'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}; 