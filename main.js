const { app, BrowserWindow } = require('electron');
const path = require('path');

// 保持对window对象的全局引用，如果不这样做，当JavaScript对象被垃圾回收时，window将会自动关闭
let mainWindow;

function createWindow() {
    // 创建浏览器窗口
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 1000,
        minHeight: 600,
        webPreferences: {
            // 禁用上下文隔离，允许在渲染进程中使用node功能
            contextIsolation: false,
            // 禁用node集成，提高安全性
            nodeIntegration: false,
            // 启用devTools
            devTools: true
        },
        // 设置窗口图标
        icon: path.join(__dirname, 'build', 'icon.ico'),
        // 设置窗口标题
        title: 'AI小说创作助手',
        // 禁用默认的窗口框架
        frame: true,
        // 设置窗口背景色
        backgroundColor: '#0f172a'
    });

    // 加载应用的index.html
    mainWindow.loadFile('index.html');

    // 打开开发者工具
    // mainWindow.webContents.openDevTools();

    // 当窗口关闭时触发
    mainWindow.on('closed', function () {
        // 取消引用window对象，如果你的应用支持多窗口，通常会把所有的window对象放在一个数组里，同时，你应该删除相应的元素
        mainWindow = null;
    });

    // 当应用被激活时触发（例如点击dock图标）
    app.on('activate', function () {
        if (mainWindow === null) createWindow();
    });
}

// 当Electron完成初始化并准备创建浏览器窗口时触发
app.on('ready', createWindow);

// 当所有窗口都关闭时退出应用
app.on('window-all-closed', function () {
    // 在macOS上，除非用户用Cmd+Q明确退出，否则应用及其菜单栏通常会保持活动状态
    if (process.platform !== 'darwin') app.quit();
});

// 防止应用在Windows上作为托盘应用运行时崩溃
app.on('before-quit', function () {
    // 在这里可以添加一些清理工作
});