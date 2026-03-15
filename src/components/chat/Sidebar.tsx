import {Avatar, Badge, Button, Divider, Dropdown, Tooltip} from "antd";
import {AnimatePresence, motion} from "framer-motion";
import {LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined, PlusOutlined, SettingOutlined,} from "@ant-design/icons";
import {useEffect, useState} from "react";
import {getCSSColors} from "../../utils/colours.ts";
import {ChatHistory} from "./ChatHistory.tsx";
import {logout, useAuth} from "../../store/auth.ts";
import {GrDocumentOutlook} from "react-icons/gr";
import {useNavigate, useParams} from "react-router-dom";
import logo from "../../assets/logo.svg";
import {useChatSession} from "../../store/chatSession.ts";

const Sidebar = () => {
    const navigate = useNavigate();
    const {chatId} = useParams<{ chatId?: string }>();
    const {user} = useAuth();
    const {setActiveChatSession} = useChatSession();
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


    useEffect(() => {
        const updateCurrentChat = () => {
            setCurrentChatId(chatId);
        }

        if (chatId) {
            updateCurrentChat()
        }
    }, [chatId]);

    const handleOpenNewChat = () => {
        navigate('/chat');
        setActiveChatSession(null);
    }

    return (
        <motion.div
            className="flex flex-col h-screen flex-shrink-0 overflow-hidden"
            animate={{
                width: collapsed ? 80 : 320,
            }}
            transition={{
                duration: 0.3,
                ease: [0.4, 0, 0.2, 1],
            }}
            style={{
                background: `linear-gradient(135deg, var(--color-surface) 0%, var(--color-bg) 100%)`,
                backdropFilter: "blur(12px)",
                borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"}`,
            }}
        >
            <motion.div
                className={`p-4 pb-0 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}
                initial={false}
            >
                {!collapsed && (
                    <motion.div
                        className="flex items-center"
                        initial={{opacity: 0}}
                        animate={{opacity: 1}}
                        exit={{opacity: 0}}
                        transition={{
                            duration: 0.2,
                            ease: "easeOut",
                        }}
                    >
                        <img className="w-[30px] h-[30px]" src={logo} alt="Logo" />
                        <span
                            className="font-semibold text-lg"
                            style={{
                                color: "var(--color-text)",
                                whiteSpace: 'nowrap',
                            }}
                        >
                            Eureka AI
                        </span>
                    </motion.div>
                )}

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
                            size="large"
                            block
                            className={`h-11 mt-5 text-base font-medium rounded-lg !border-0 transition-all duration-200 flex items-center justify-center ${!collapsed ? 'gap-2' : ''}`}
                            style={{
                                background: `linear-gradient(135deg, var(--color-primary), var(--color-accent))`,
                                color: "white",
                                boxShadow: `0 8px 24px ${isDark ? "rgba(91, 127, 255, 0.2)" : "rgba(99, 102, 241, 0.15)"}`,
                            }}
                            onClick={handleOpenNewChat}
                        >
                            <PlusOutlined style={{fontSize: '16px'}}/>
                            {!collapsed && (
                                <motion.span
                                    initial={{opacity: 0, width: 0}}
                                    animate={{opacity: 1, width: 'auto'}}
                                    exit={{opacity: 0, width: 0}}
                                    transition={{
                                        duration: 0.2,
                                        ease: "easeOut",
                                    }}
                                    style={{
                                        overflow: 'hidden',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    New Chat
                                </motion.span>
                            )}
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
                        block
                        type="text"
                        size="large"
                        className={`rounded-lg h-10 transition-all duration-200 flex items-center ${collapsed ? 'justify-center' : 'justify-start gap-2'}`}
                        style={{
                            color: "var(--color-text)",
                            background: "transparent",
                        }}
                    >
                        <SettingOutlined style={{fontSize: '16px'}}/>
                        {!collapsed && (
                            <motion.span
                                initial={{opacity: 0, width: 0}}
                                animate={{opacity: 1, width: 'auto'}}
                                exit={{opacity: 0, width: 0}}
                                transition={{
                                    duration: 0.2,
                                    ease: "easeOut",
                                }}
                                style={{
                                    overflow: 'hidden',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                Settings
                            </motion.span>
                        )}
                    </Button>
                </motion.div>

                {user && (
                    <Dropdown menu={{items: userMenu}} trigger={["click"]} placement="topCenter">
                        <motion.div
                            className={`flex items-center p-2 rounded-lg cursor-pointer transition-all duration-50 ${collapsed ? 'justify-center' : 'gap-3'}`}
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
                                        initial={{opacity: 0, x: -20}}
                                        animate={{opacity: 1, x: 0}}
                                        exit={{opacity: 0, x: -20}}
                                        transition={{duration: 0.2, ease: "easeOut"}}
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
        </motion.div>
    );
};

export default Sidebar;