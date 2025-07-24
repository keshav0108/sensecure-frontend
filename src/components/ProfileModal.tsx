import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { userHelpers } from '../helper/backend_helper';
import { useUser } from '../lib/context/UserContext';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose }) => {
  const { profile, isLoading } = useUser();

  return (
    <Dialog open={open} onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Profile</DialogTitle>
          <DialogDescription>View your profile details.</DialogDescription>
        </DialogHeader>
        {isLoading || !profile ? (
          <div className="py-8 text-center text-gray-500">Loading profile...</div>
        ) : (
          <div className="space-y-6 py-2">
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
              <Input
                id="email"
                value={profile.email || ''}
                disabled
                aria-label="Email"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="organizations" className="block text-sm font-medium text-gray-700">Organizations</label>
              <div className="rounded border px-3 py-2 bg-gray-50 text-gray-700 min-h-[40px]">
                {profile.organizations && profile.organizations.length > 0 ? (
                  <ul className="list-disc pl-5">
                    {profile.organizations.map(org => (
                      <li key={org.id}>{org.name}</li>
                    ))}
                  </ul>
                ) : (
                  <span>No organization</span>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ProfileModal; 