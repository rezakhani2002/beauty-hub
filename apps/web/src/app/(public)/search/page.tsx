import { Metadata } from 'next';
import SearchClient from './SearchClient';

export const metadata: Metadata = {
  title: 'جستجوی سالن‌های زیبایی و کلینیک‌ها | بیوتی‌هاب',
  description: 'بهترین سالن‌های زیبایی و کلینیک‌های پوست و مو را بر اساس موقعیت مکانی و خدمات جستجو کنید.',
};

export default function SearchPage() {
  return (
    <div className="search-page-container">
      <header className="search-header">
        <h1>جستجوی سالن‌ها و کلینیک‌ها</h1>
        <p>مجموعه‌ای از بهترین متخصصین زیبایی در نزدیکی شما</p>
      </header>
      
      <main className="search-main">
        <SearchClient />
      </main>
    </div>
  );
}
