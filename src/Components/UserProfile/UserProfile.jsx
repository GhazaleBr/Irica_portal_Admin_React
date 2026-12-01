import React, { useRef, useState } from "react";
import "./UserProfile.css";

const DEFAULT_USER = {
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  nationalCode: "0018475291",
  fullName: "علیرضا رضایی",
  mobile: "09123456789",
  role: "کارشناس امور گمرکی",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
};

const UserProfile = ({ user = DEFAULT_USER, onSaveProfile }) => {
  const [lang, setLang] = useState("fa"); // 'fa' | 'en'
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState(user);
  const fileInputRef = useRef(null);

  const handleInputChange = (field, value) => {
    setProfileData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const newUrl = URL.createObjectURL(file);
      setProfileData((prev) => ({ ...prev, avatarUrl: newUrl }));
    }
  };

  const handleSave = () => {
    setIsEditing(false);
    if (onSaveProfile) {
      onSaveProfile(profileData);
    }
  };

  return (
    <div className="profile-page" dir={lang === "fa" ? "rtl" : "ltr"}>
      <div className="profile-container">
        {/* هدر و مشخصات اصلی */}
        <section className="profile-card-header">
          <div className="profile-cover" />
          <div className="profile-header-content">
            {/* تصویر آواتار */}
            <div className="profile-avatar-wrapper">
              <img
                src={profileData.avatarUrl}
                alt={profileData.fullName}
                className="profile-avatar"
              />
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: "none" }}
                accept="image/*"
                onChange={handleAvatarChange}
              />
              <button
                type="button"
                className="avatar-upload-badge"
                title="تغییر عکس نمایه"
                onClick={() => fileInputRef.current?.click()}
              >
                📷
              </button>
            </div>

            {/* نام و نقش */}
            <div className="profile-main-meta">
              <h2 className="profile-name">
                {profileData.fullName}
                <span className="status-chip active">
                  ● {lang === "fa" ? "کاربر فعال" : "Active"}
                </span>
              </h2>
              <p className="profile-role">{profileData.role}</p>
            </div>

            {/* کلیدهای عملیات */}
            <div className="header-action-group">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setLang((prev) => (prev === "fa" ? "en" : "fa"))}
              >
                🌐 {lang === "fa" ? "English" : "فارسی"}
              </button>

              {isEditing ? (
                <button type="button" className="btn-primary" onClick={handleSave}>
                  💾 {lang === "fa" ? "ذخیره تغییرات" : "Save Changes"}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsEditing(true)}
                >
                  ✏️ {lang === "fa" ? "ویرایش" : "Edit"}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* اطلاعات دریافتی از API */}
        <section className="profile-details-section">
          <div className="details-grid">
            {/* شناسه کاربری (id) */}
            <div className="detail-item">
              <span className="detail-label">
                {lang === "fa" ? "شناسه کاربری (ID)" : "User ID"}
              </span>
              <span className="detail-value" dir="ltr">
                {profileData.id}
              </span>
            </div>

            {/* کدملی (nationalCode) */}
            <div className="detail-item">
              <span className="detail-label">
                {lang === "fa" ? "کد ملی" : "National Code"}
              </span>
              <span className="detail-value">{profileData.nationalCode}</span>
            </div>

            {/* نام و نام خانوادگی (fullName) */}
            <div className="detail-item">
              <span className="detail-label">
                {lang === "fa" ? "نام و نام خانوادگی" : "Full Name"}
              </span>
              {isEditing ? (
                <input
                  type="text"
                  className="profile-input"
                  value={profileData.fullName}
                  onChange={(e) => handleInputChange("fullName", e.target.value)}
                />
              ) : (
                <span className="detail-value">{profileData.fullName}</span>
              )}
            </div>

            {/* شماره همراه (mobile) */}
            <div className="detail-item">
              <span className="detail-label">
                {lang === "fa" ? "شماره همراه" : "Mobile"}
              </span>
              {isEditing ? (
                <input
                  type="text"
                  dir="ltr"
                  className="profile-input"
                  value={profileData.mobile}
                  onChange={(e) => handleInputChange("mobile", e.target.value)}
                />
              ) : (
                <span className="detail-value" dir="ltr">
                  {profileData.mobile}
                </span>
              )}
            </div>

            {/* نقش کاربری (role) */}
            <div className="detail-item">
              <span className="detail-label">
                {lang === "fa" ? "نقش / سمت" : "Role"}
              </span>
              {isEditing ? (
                <input
                  type="text"
                  className="profile-input"
                  value={profileData.role}
                  onChange={(e) => handleInputChange("role", e.target.value)}
                />
              ) : (
                <span className="detail-value">{profileData.role}</span>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default UserProfile;
