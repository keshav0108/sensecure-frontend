import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { userHelpers } from '../helper/backend_helper';
import { useUser } from '../lib/context/UserContext';
import { documentHelpers } from '../helper/backend_helper';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose }) => {
  const { profile, isLoading, refreshProfile } = useUser();
  const [mobile, setMobile] = useState('');
  const [mobileLoading, setMobileLoading] = useState(false);
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [mobileSuccess, setMobileSuccess] = useState<string | null>(null);
  const [isEditingMobile, setIsEditingMobile] = useState(false);
  const [originalMobile, setOriginalMobile] = useState('');
  // Country code options (can be expanded)
  const COUNTRY_CODES = [
    { code: '+1', label: '🇺🇸 +1' },
    { code: '+44', label: '🇬🇧 +44' },
    { code: '+91', label: '🇮🇳 +91' },
    { code: '+61', label: '🇦🇺 +61' },
    { code: '+81', label: '🇯🇵 +81' },
    { code: '+49', label: '🇩🇪 +49' },
    { code: '+33', label: '🇫🇷 +33' },
    { code: '+971', label: '🇦🇪 +971' },
    { code: '+86', label: '🇨🇳 +86' },
    { code: '+7', label: '🇷🇺 +7' },
  ];
  const [countryCode, setCountryCode] = useState('+91');
  const [localNumber, setLocalNumber] = useState('');

  useEffect(() => {
    if (profile && open) {
      // Parse country code and number from profile.mobile
      let code = '+91';
      let number = '';
      if (profile.mobile) {
        const match = profile.mobile.match(/^(\+\d{1,4})[\s-]?([\d\s-]+)$/);
        if (match) {
          code = match[1];
          number = match[2].replace(/[^\d]/g, '');
        } else {
          number = profile.mobile.replace(/[^\d]/g, '');
        }
      }
      setCountryCode(code);
      setLocalNumber(number);
      setMobile(profile.mobile || '');
      setOriginalMobile(profile.mobile || '');
      setMobileError(null);
      setMobileSuccess(null);
      setIsEditingMobile(false);
    }
  }, [profile, open]);

  const validateMobile = (value: string) => {
    // 7-20 chars, digits, spaces, plus, hyphens
    return /^[- +\d]{7,20}$/.test(value);
  };

  const handleEditClick = () => {
    setIsEditingMobile(true);
  };

  const handleCancelEdit = () => {
    setMobile(originalMobile);
    setMobileError(null);
    setMobileSuccess(null);
    setIsEditingMobile(false);
  };

  const handleMobileSave = async () => {
    setMobileLoading(true);
    setMobileError(null);
    setMobileSuccess(null);
    const fullMobile = `${countryCode}${localNumber ? '-' : ''}${localNumber}`;
    if (localNumber && !validateMobile(fullMobile)) {
      setMobileError('Invalid mobile number format.');
      setMobileLoading(false);
      return;
    }
    try {
      await userHelpers.updateMobile(fullMobile);
      setMobileSuccess('Mobile number updated!');
      await refreshProfile();
      setIsEditingMobile(false);
      setOriginalMobile(fullMobile);
    } catch (err: any) {
      setMobileError(err.message || 'Failed to update mobile number');
    } finally {
      setMobileLoading(false);
    }
  };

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
              <label htmlFor="mobile" className="block text-sm font-medium text-gray-700">Mobile Number</label>
              <div className="flex gap-2 items-center">
                <select
                  className="rounded-md border border-gray-300 bg-white px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={countryCode}
                  onChange={e => setCountryCode(e.target.value)}
                  disabled={!isEditingMobile || mobileLoading}
                  aria-label="Country code"
                  style={{ minWidth: '80px' }}
                >
                  {COUNTRY_CODES.map(opt => (
                    <option key={opt.code} value={opt.code}>{opt.label}</option>
                  ))}
                </select>
                <Input
                  id="mobile"
                  value={localNumber}
                  onChange={e => setLocalNumber(e.target.value.replace(/[^\d]/g, ''))}
                  aria-label="Mobile Number"
                  placeholder="Enter mobile number"
                  disabled={!isEditingMobile || mobileLoading}
                  className="w-full"
                  maxLength={16}
                />
                {!isEditingMobile ? (
                  <Button
                    type="button"
                    onClick={handleEditClick}
                    disabled={mobileLoading}
                    variant="secondary"
                  >
                    Edit
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      onClick={handleMobileSave}
                      disabled={mobileLoading || !localNumber}
                      variant="default"
                    >
                      {mobileLoading ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={mobileLoading}
                      variant="outline"
                    >
                      Cancel
                    </Button>
                  </>
                )}
              </div>
              {mobileError && <div className="text-xs text-red-600 mt-1">{mobileError}</div>}
              {mobileSuccess && <div className="text-xs text-green-600 mt-1">{mobileSuccess}</div>}
              <div className="text-xs text-gray-400 mt-1">7-20 chars, digits, spaces, plus, hyphens allowed. Country code required.</div>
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