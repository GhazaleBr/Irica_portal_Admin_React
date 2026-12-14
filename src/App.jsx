import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';

// کامپوننت‌های پایه و لی‌اوت
import Header from './Components/Header/Header';
import Sidebar from './Components/Sidebar/Sidebar';
import ProtectedRoute from './Components/Auth/ProtectedRoute';
import IamLoginPrompt from './Components/Auth/IamLoginPrompt';
import ServiceCards from './Components/ServiceCard/ServiceCards';
import Card from './Components/ManageCard/Card';

// کامپوننت‌های فرم‌ها و ماژول‌ها
import AddNewsForm from './Components/News/AddNewsForm';
import NewsSearchModal from './Components/News/NewsSearchModal';
import DirectiveAddForm from './Components/Laws/DirectiveAddForm';
import ContractAddForm from './Components/Contract/ContractAddForm';
import ContentAddForm from './Components/Content/ContentAddForm';
import CategoryManager from './Components/CategoryManager/CategoryManager';
import BannerCustomizer from './Components/BannerManager/BannerCustomizer';
import CreateSubPortal from './Components/SubPortal/CreateSubPortal';
import MediaUploader from './Components/Media/MediaUploader';
import UserProfile from './Components/UserProfile/UserProfile';
import TenderForm from './Components/Tender/TenderForm';
import FormBuilder from './Components/Formbuilder/FormBuilder';
import DirectiveManageList from './Components/Laws/DirectiveManageList';
import ContractManageList from './Components/Contract/ContractManageList';
import TenderDeactivate from './Components/Tender/TenderDeactivate';
import FormDeactivate from './Components/Formbuilder/FormDeactivate';
import ContentDeactivate from './Components/Content/ContentDeactivate';
import CategoryDeactivation from './Components/CategoryManager/CategoryDeactivation';
import NewsList from './Components/News/NewsList';


// سرویس‌ها و استایل
import { getUserInfo } from './services/getuserinfo';
import './App.css';

const IAM_LOGIN_URL = import.meta.env?.VITE_IAM_LOGIN_URL || 'https://iam.example.com/login';

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('app-theme') || 'light');
  const [selectedMenu, setSelectedMenu] = useState('dashboard');
  const [activeModal, setActiveModal] = useState(null);

  // استیت احراز هویت
  const [token, setToken] = useState(() => sessionStorage.getItem('token'));
  const [userData, setUserData] = useState(() => {
    try {
      const saved = sessionStorage.getItem('userData');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoadingUser, setIsLoadingUser] = useState(false);

  // تغییر تم
  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('app-theme', nextTheme);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // خروج کامل کاربر
  const handleLogout = useCallback(() => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('userData');
    localStorage.removeItem('token');
    setToken(null);
    setUserData(null);
  }, []);

  // دریافت اطلاعات کاربر در صورت داشتن توکن
  const fetchUserProfile = useCallback(async () => {
    try {
      setIsLoadingUser(true);
      const data = await getUserInfo();
      setUserData(data);
      sessionStorage.setItem('userData', JSON.stringify(data));
    } catch (error) {
      console.error('خطا در دریافت اطلاعات کاربر:', error);
      if (error?.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setIsLoadingUser(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    if (token && !userData) {
      fetchUserProfile();
    }
  }, [token, userData, fetchUserProfile]);

  const handleLoginSuccess = (newToken) => {
    sessionStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const handleLoginRedirect = () => {
    const currentOriginUrl = window.location.href.split('#')[0];
    const encodedReturnUrl = encodeURIComponent(currentOriginUrl);
    const separator = IAM_LOGIN_URL.includes('?') ? '&' : '?';
    window.location.href = `${IAM_LOGIN_URL}${separator}redirect_uri=${encodedReturnUrl}`;
  };

  const handleCardClick = (card) => {
    console.log('کارت انتخاب شده:', card?.title);
  };

  const handleFilesChange = (files) => {
    console.log('فایل‌های آماده ارسال:', files);
  };

  // داده‌های کارت‌های ماژول‌ها
  const newsCardsData = [
    { title: 'درج خبر', description: 'ثبت و ایجاد خبر جدید در سامانه', to: '/addnews/create', type: 'create' },
    { title: 'ویرایش خبر', description: 'ویرایش، به‌روزرسانی و مدیریت اخبار ثبت‌شده', to: '/addnews/edit', type: 'edit' }
  ];

  const lawsCardsData = [
    { title: 'درج بخشنامه', description: 'ثبت و ایجاد بخشنامه جدید در سامانه', to: '/addlaws/create', type: 'create' },
    { title: 'ویرایش بخشنامه', description: 'ویرایش، به‌روزرسانی و مدیریت بخشنامه ثبت‌شده', to: '/addlaws/edit', type: 'edit' }
  ];

  const contractCardsData = [
    { title: 'درج قرارداد', description: 'ثبت و ایجاد قرارداد جدید در سامانه', to: '/addcontract/create', type: 'create' },
    { title: 'ویرایش قرارداد', description: 'ویرایش، به‌روزرسانی و مدیریت قرارداد ثبت‌شده', to: '/addcontract/edit', type: 'edit' }
  ];

  const contentCardsData = [
    { title: 'درج محتوا', description: 'ثبت و ایجاد محتوا جدید در سامانه', to: '/addcontent/create', type: 'create' },
    { title: 'ویرایش محتوا', description: 'ویرایش، به‌روزرسانی و مدیریت محتوای ثبت‌شده', to: '/addcontent/edit', type: 'edit' }
  ];

  const categoryCardsData = [
    { title: 'درج طبقه‌بندی', description: 'ثبت و ایجاد طبقه‌بندی جدید در سامانه', to: '/addcategory/create', type: 'create' },
    { title: 'ویرایش طبقه‌بندی', description: 'ویرایش، به‌روزرسانی و مدیریت طبقه‌بندی ثبت‌شده', to: '/addcategory/edit', type: 'edit' }
  ];

  const mediaCardsData = [
    { title: 'درج چندرسانه‌ای', description: 'ثبت و ایجاد چندرسانه‌ای جدید در سامانه', to: '/uploadmedia/create', type: 'create' },
    { title: 'ویرایش چندرسانه‌ای', description: 'ویرایش، به‌روزرسانی و مدیریت چندرسانه‌ای ثبت‌شده', to: '/uploadmedia/edit', type: 'edit' }
  ];

  const tenderCardsData = [
    { title: 'درج مناقصه', description: 'ثبت و ایجاد مناقصه جدید در سامانه', to: '/tender/create', type: 'create' },
    { title: 'ویرایش مناقصه', description: 'ویرایش، به‌روزرسانی و مدیریت مناقصه ثبت‌شده', to: '/tender/edit', type: 'edit' }
  ];

    const formCardsData = [
    { title: 'درج فرم', description: 'ثبت و ایجاد فرم جدید در سامانه', to: '/form/create', type: 'create' },
    { title: 'ویرایش فرم', description: 'ویرایش، به‌روزرسانی و مدیریت فرم ثبت‌شده', to: '/form/edit', type: 'edit' }
  ];

  const bannerCardsData = [
    { title: 'درج بنر', description: 'ثبت و ایجاد بنر جدید در سامانه', to: '/banner/create', type: 'create' },
    { title: 'ویرایش بنر', description: 'ویرایش، به‌روزرسانی و مدیریت بنر ثبت‌شده', to: '/banner/edit', type: 'edit' }
  ];


  const isAuthenticated = Boolean(token);

  return (
    <div className="app-layout" data-theme={theme}>
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        token={token}
        userData={userData}
        isLoadingUser={isLoadingUser}
        onLogout={handleLogout}
        onLoginSuccess={handleLoginSuccess}
        iamLoginUrl={IAM_LOGIN_URL}
      />

      <div className="main-wrapper">
        {isAuthenticated && (
          <Sidebar onSelect={(menuId) => setSelectedMenu(menuId.split(':')[0])} />
        )}

        <main className="content-area">
          <Routes>
            {/* صفحه اصلی */}
            <Route
              path="/"
              element={
                isAuthenticated ? (
                  <ServiceCards activeCategory={selectedMenu} onCardClick={handleCardClick} />
                ) : (
                  <div className="auth-card-container">
                    <IamLoginPrompt onLoginRedirect={handleLoginRedirect} />
                  </div>
                )
              }
            />

            {/* ماژول اخبار */}
            <Route
              path="/addnews"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={newsCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addnews/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <AddNewsForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addnews/edit"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <NewsList/>
                </ProtectedRoute>
              }
            />

            {/* ماژول بخشنامه‌ها و قوانین */}
            <Route
              path="/addlaws"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={lawsCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addlaws/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <DirectiveAddForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/addlaws/edit"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <DirectiveManageList />
                </ProtectedRoute>
              }
            />

            {/* ماژول قراردادها */}
            <Route
              path="/addcontract"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={contractCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addcontract/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <ContractAddForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/addcontract/edit"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <ContractManageList />
                </ProtectedRoute>
              }
            />

            {/* ماژول محتوا */}
            <Route
              path="/addcontent"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={contentCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addcontent/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <ContentAddForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/addcontent/edit"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <ContentDeactivate />
                </ProtectedRoute>
              }
            />

            {/* ماژول طبقه‌بندی / دسته‌بندی */}
            <Route
              path="/addcategory"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={categoryCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/addcategory/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <CategoryManager />
                </ProtectedRoute>
              }
            />

            <Route
              path="/addcategory/edit"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <CategoryDeactivation />
                </ProtectedRoute>
              }
            />


            {/* بنر و زیرپرتال */}

            
            <Route
              path="/banner"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                <Card cards={bannerCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/banner/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <BannerCustomizer
                    mediaModel="/api/admin/media/upload"
                    onSave={(data) => console.log(data)}
                  />
                </ProtectedRoute>
              }
            />



            <Route
              path="/createsubportal"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <CreateSubPortal />
                </ProtectedRoute>
              }
            />

            {/* ماژول رسانه */}
            <Route
              path="/uploadmedia"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={mediaCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/uploadmedia/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <div style={{ padding: '24px' }}>
                    <MediaUploader maxSizeMB={25} maxFiles={8} onFilesChange={handleFilesChange} />
                  </div>
                </ProtectedRoute>
              }
            />

            {/* پروفایل، مناقصات، فرم‌ساز */}
            <Route
              path="/userprofile"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <UserProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tender/"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={tenderCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              } 
            />
            <Route
              path="tender/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <TenderForm />
                </ProtectedRoute>
              } 
            />
            <Route
              path="tender/edit"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <TenderDeactivate/>
                </ProtectedRoute>
              } 
            />

            <Route
              path="/form"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <Card cards={formCardsData} activeModal={activeModal} setActiveModal={setActiveModal} />
                </ProtectedRoute>
              }
            />

            <Route
              path="/form/create"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <FormBuilder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/form/edit"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated} isLoadingUser={isLoadingUser} userData={userData}>
                  <FormDeactivate />
                </ProtectedRoute>
              }
            />

            {/* ۴۰۴ */}
            <Route path="*" element={<div className="p-4 text-center">صفحه مورد نظر یافت نشد.</div>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
