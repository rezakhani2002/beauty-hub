import { Metadata } from 'next';
import ProfileClient from './ProfileClient';

export const metadata: Metadata = {
  title: 'پروفایل من | بیوتی‌هاب',
  description: 'مشاهده و ویرایش اطلاعات پروفایل شما',
};

export default function ProfilePage() {
  return <ProfileClient />;
}
