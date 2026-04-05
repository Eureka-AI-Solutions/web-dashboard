import { useState } from "react";
import { Avatar, Button, Form, Input, message, Popconfirm } from "antd";
import { EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { motion } from "framer-motion";
import { useAuth, logout } from "../store/auth";
import { useNavigate } from "react-router-dom";
import { api } from "../api/api";
import moment from "moment";

interface ProfileFormValues {
  firstName: string;
  lastName: string;
  email: string;
}

const Profile = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form] = Form.useForm<ProfileFormValues>();

  if (!user) return null;

  const [firstName, ...lastNameParts] = user.fullName?.split(" ") ?? [""];
  const lastName = lastNameParts.join(" ");

  const handleSave = async (values: ProfileFormValues) => {
    setSaving(true);
    try {
      const fullName = [values.firstName, values.lastName]
        .filter(Boolean)
        .join(" ");
      const res = await api.put("/v1/users/me", {
        fullName,
        email: values.email,
      });
      useAuth
        .getState()
        .setUserAndToken(useAuth.getState().accessToken!, res.data.user);
      message.success("Profile updated");
      setEditMode(false);
    } catch {
      message.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete("/v1/users/me");
      await logout();
      navigate("/login");
    } catch {
      message.error("Failed to delete account");
      setDeleting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="py-6 sm:py-8 px-4 sm:px-10 max-w-[900px] mx-auto h-full overflow-y-auto"
    >
      {/* Profile header */}
      <div className="flex items-start sm:items-center justify-between p-4 sm:p-6 bg-[var(--color-surface)] rounded-[14px] border border-[var(--color-border)] mb-5 sm:mb-6 gap-3">
        <div className="flex items-center gap-3 sm:gap-[18px]">
          <Avatar
            size={52}
            style={{
              background:
                "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
              color: "white",
              fontWeight: 700,
              fontSize: "1.3rem",
              flexShrink: 0,
            }}
          >
            {user.fullName?.charAt(0).toUpperCase() || "U"}
          </Avatar>
          <div>
            <h2 className="text-[1.05rem] sm:text-[1.2rem] font-bold text-[var(--color-text)] m-0 mb-0.5">
              {user.fullName}
            </h2>
            <div className="text-sm text-[var(--color-text-secondary)] mb-1 break-all">
              {user.email}
            </div>
            <div className="text-[0.78rem] text-[var(--color-text-secondary)] opacity-70">
              Member since {moment(user.createdAt).format("MMM YYYY")}
            </div>
          </div>
        </div>

        <Button
          icon={<EditOutlined />}
          onClick={() => {
            setEditMode(true);
            form.setFieldsValue({ firstName, lastName, email: user.email });
          }}
          style={{ borderRadius: "8px", flexShrink: 0 }}
        >
          <span className="hidden sm:inline">Edit profile</span>
          <span className="sm:hidden">Edit</span>
        </Button>
      </div>

      {/* Responsive layout: stacked on mobile, two-column on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 sm:gap-5 items-start">
        {/* Personal information */}
        <div className="bg-[var(--color-surface)] rounded-[14px] border border-[var(--color-border)] p-4 sm:p-6">
          <h3 className="text-[0.95rem] font-semibold text-[var(--color-text)] m-0 mb-5">
            Personal Information
          </h3>

          <Form
            form={form}
            layout="vertical"
            initialValues={{ firstName, lastName, email: user.email }}
            onFinish={handleSave}
            disabled={!editMode}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Form.Item
                name="firstName"
                label="First name"
                rules={[{ required: true, message: "Required" }]}
                style={{ margin: 0 }}
              >
                <Input size="large" />
              </Form.Item>
              <Form.Item
                name="lastName"
                label="Last name"
                style={{ margin: 0 }}
              >
                <Input size="large" />
              </Form.Item>
            </div>

            <Form.Item
              name="email"
              label="Email address"
              rules={[
                { required: true, message: "Required" },
                { type: "email", message: "Invalid email" },
              ]}
              style={{ marginTop: "16px", marginBottom: "20px" }}
            >
              <Input size="large" />
            </Form.Item>

            {editMode && (
              <div className="flex gap-2">
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={saving}
                  style={{ borderRadius: "8px", fontWeight: 600 }}
                >
                  Save changes
                </Button>
                <Button
                  onClick={() => setEditMode(false)}
                  style={{ borderRadius: "8px" }}
                >
                  Cancel
                </Button>
              </div>
            )}
          </Form>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4">
          {/* Account info */}
          <div className="bg-[var(--color-surface)] rounded-[14px] border border-[var(--color-border)] p-4 sm:p-5">
            <h3 className="text-[0.95rem] font-semibold text-[var(--color-text)] m-0 mb-4">
              Account
            </h3>
            <div className="flex flex-col gap-3">
              {[
                { label: "Plan", value: "Free" },
                {
                  label: "Member since",
                  value: moment(user.createdAt).format("MMM YYYY"),
                },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-sm text-[var(--color-text-secondary)]">
                    {label}
                  </span>
                  <span className="text-sm font-medium text-[var(--color-text)]">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Danger zone */}
          <div className="bg-[var(--color-surface)] rounded-[14px] border border-red-600/25 p-4 sm:p-5">
            <h3 className="text-[0.95rem] font-semibold text-red-600 m-0 mb-2">
              Danger Zone
            </h3>
            <p className="text-[0.8rem] text-[var(--color-text-secondary)] mb-4 leading-[1.5]">
              Permanently delete your account and all associated data. This
              action cannot be undone.
            </p>
            <Popconfirm
              title="Delete account?"
              description="This will permanently delete your account and all data."
              onConfirm={handleDelete}
              okText="Delete"
              okButtonProps={{ danger: true, loading: deleting }}
              cancelText="Cancel"
            >
              <Button
                danger
                icon={<DeleteOutlined />}
                loading={deleting}
                style={{ borderRadius: "8px" }}
              >
                Delete account
              </Button>
            </Popconfirm>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Profile;
