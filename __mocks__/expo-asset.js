module.exports = {
    __esModule: true,
    Asset: {
        fromModule: jest.fn().mockReturnValue({
            downloadAsync: jest.fn(),
            localUri: 'file:///localUri'
        })
    }
};
