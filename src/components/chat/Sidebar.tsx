import {Avatar, Badge, Button, Divider, Dropdown, Tooltip} from "antd";
import {AnimatePresence, motion} from "framer-motion";
import {LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined, PlusOutlined, SettingOutlined,} from "@ant-design/icons";
import {useState} from "react";
import {getCSSColors} from "../../utils/colours.ts";
import {ChatHistory} from "./ChatHistory.tsx";
import {logout, useAuth} from "../../store/auth.ts";
import {GrDocumentOutlook} from "react-icons/gr";
import {useNavigate} from "react-router-dom";

const Sidebar = () => {
    const navigate = useNavigate();
    const {user} = useAuth();
    const colors = getCSSColors();
    const [collapsed, setCollapsed] = useState(true);
    const [currentChatId, setCurrentChatId] = useState<string>();

    const isDark = colors.primary.includes("7f") || colors.primary.includes("ff");

    const userMenu = [
        {
            key: "documents",
            label: "Documents",
            icon: <GrDocumentOutlook/>,
            onClick: () => navigate('/documents'),
        },
        {
            key: "logout",
            label: "Log out",
            onClick: () => {
                logout();
                navigate('/login');
            },
            icon: <LogoutOutlined/>,
            danger: true,
        },
    ];

    return (
        <div
            className={`transition-all duration-300 flex flex-col h-screen flex-shrink-0 ${collapsed ? "w-20" : "w-80"}`}
            style={{
                background: `linear-gradient(135deg, var(--color-surface) 0%, var(--color-bg) 100%)`,
                backdropFilter: "blur(12px)",
                borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"}`,
            }}
        >
            <motion.div
                className="p-4 flex items-center justify-between"
                initial={false}
            >
                <AnimatePresence mode="wait">
                    {!collapsed && (
                        <motion.div
                            key="logo"
                            className="flex items-center gap-2"
                        >
                            <span className="font-semibold text-lg underline" style={{color: "var(--color-text)"}}>
                                EurekaAI
                            </span>
                        </motion.div>
                    )}
                </AnimatePresence>

                <Button
                    type="text"
                    size="large"
                    icon={collapsed ? <MenuUnfoldOutlined/> : <MenuFoldOutlined/>}
                    onClick={() => setCollapsed(!collapsed)}
                    className="text-base"
                    style={{color: "var(--color-text)"}}
                />
            </motion.div>

            <Divider
                className="!my-3"
                style={{
                    borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                }}
            />

            <div className="px-4 pb-4">
                <motion.div whileHover={{y: -2}} whileTap={{scale: 0.95}}>
                    <Tooltip title={collapsed ? "New Chat" : ""} placement="right">
                        <Button
                            icon={<PlusOutlined/>}
                            size="large"
                            block
                            className="h-11 text-base font-medium rounded-lg !border-0 transition-all duration-200"
                            style={{
                                background: `linear-gradient(135deg, var(--color-primary), var(--color-accent))`,
                                color: "white",
                                boxShadow: `0 8px 24px ${isDark ? "rgba(91, 127, 255, 0.2)" : "rgba(99, 102, 241, 0.15)"}`,
                            }}
                            onClick={() =>
                                navigate('/chat', {
                                    state: {newChat: true, timestamp: Date.now()}
                                })
                            }
                        >
                            {!collapsed && "New Chat"}
                        </Button>
                    </Tooltip>
                </motion.div>
            </div>

            <ChatHistory
                collapsed={collapsed}
                onSelectChat={setCurrentChatId}
                currentChatId={currentChatId}
            />

            <div
                className="p-4 space-y-3 border-t"
                style={{
                    borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                }}
            >
                <motion.div
                    className="rounded-lg overflow-hidden"
                    whileHover={{background: "var(--color-hover)"}}
                    whileTap={{scale: 0.98}}
                    style={{background: "var(--color-surface-elevated)"}}
                >
                    <Button
                        icon={<SettingOutlined/>}
                        block
                        type="text"
                        size="large"
                        className="justify-start rounded-lg h-10 transition-all duration-200"
                        style={{
                            color: "var(--color-text)",
                            background: "transparent",
                        }}
                    >
                        {!collapsed && "Settings"}
                    </Button>
                </motion.div>

                {user && (
                    <Dropdown menu={{items: userMenu}} trigger={["click"]} placement="topCenter">
                        <motion.div
                            className="flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all duration-50"
                            whileHover={{
                                background: "var(--color-hover)",
                            }}
                            whileTap={{scale: 0.98}}
                        >
                            <Badge dot color="var(--color-primary)" offset={[-4, 4]}>
                                <Avatar
                                    size={36}
                                    className="font-semibold flex items-center justify-center flex-shrink-0"
                                    style={{
                                        background: `linear-gradient(135deg, var(--color-primary), var(--color-accent))`,
                                        color: "white",
                                    }}
                                >
                                    {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                                </Avatar>
                            </Badge>

                            <AnimatePresence mode="wait">
                                {!collapsed && (
                                    <motion.div
                                        key="user-info"
                                        initial={{opacity: 0, x: -10}}
                                        animate={{opacity: 1, x: 0}}
                                        exit={{opacity: 0, x: -10}}
                                        transition={{duration: 0.2}}
                                        className="flex-1 min-w-0"
                                    >
                                        <p className="text-sm font-medium truncate"
                                           style={{color: "var(--color-text)"}}>
                                            {user?.fullName}
                                        </p>
                                        <p className="text-xs truncate" style={{color: "var(--color-text-secondary)"}}>
                                            {user?.email}
                                        </p>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                        </motion.div>
                    </Dropdown>
                )}
            </div>
        </div>
    );
};

export default Sidebar;