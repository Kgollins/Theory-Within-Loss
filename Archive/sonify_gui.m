function varargout = sonify_gui(varargin)
% SONIFY_GUI MATLAB code for sonify_gui.fig
%      SONIFY_GUI, by itself, creates a new SONIFY_GUI or raises the existing
%      singleton*.
%
%      H = SONIFY_GUI returns the handle to a new SONIFY_GUI or the handle to
%      the existing singleton*.
%
%      SONIFY_GUI('CALLBACK',hObject,eventData,handles,...) calls the local
%      function named CALLBACK in SONIFY_GUI.M with the given input arguments.
%
%      SONIFY_GUI('Property','Value',...) creates a new SONIFY_GUI or raises the
%      existing singleton*.  Starting from the left, property value pairs are
%      applied to the GUI before sonify_gui_OpeningFcn gets called.  An
%      unrecognized property name or invalid value makes property application
%      stop.  All inputs are passed to sonify_gui_OpeningFcn via varargin.
%
%      *See GUI Options on GUIDE's Tools menu.  Choose "GUI allows only one
%      instance to run (singleton)".
%
% See also: GUIDE, GUIDATA, GUIHANDLES

% Edit the above text to modify the response to help sonify_gui

% Last Modified by GUIDE v2.5 13-Aug-2014 13:56:18

% Begin initialization code - DO NOT EDIT
gui_Singleton = 1;
gui_State = struct('gui_Name',       mfilename, ...
                   'gui_Singleton',  gui_Singleton, ...
                   'gui_OpeningFcn', @sonify_gui_OpeningFcn, ...
                   'gui_OutputFcn',  @sonify_gui_OutputFcn, ...
                   'gui_LayoutFcn',  [] , ...
                   'gui_Callback',   []);
if nargin && ischar(varargin{1})
    gui_State.gui_Callback = str2func(varargin{1});
end

if nargout
    [varargout{1:nargout}] = gui_mainfcn(gui_State, varargin{:});
else
    gui_mainfcn(gui_State, varargin{:});
end
% End initialization code - DO NOT EDIT


% --- Executes during object creation, after setting all properties.
function indicatior_i_CreateFcn(hObject, eventdata, handles)
% hObject    handle to indicatior_i (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    empty - handles not created until after all CreateFcns called


% --- Executes just before sonify_gui is made visible.
function sonify_gui_OpeningFcn(hObject, eventdata, handles, varargin)
% This function has no output args, see OutputFcn.
% hObject    handle to figure
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)
% varargin   command line arguments to sonify_gui (see VARARGIN)

% Choose default command line output for sonify_gui
handles.output = hObject;

% Update handles structure
guidata(hObject, handles);

% UIWAIT makes sonify_gui wait for user response (see UIRESUME)
% uiwait(handles.figure1);


% --- Outputs from this function are returned to the command line.
function varargout = sonify_gui_OutputFcn(hObject, eventdata, handles) 
% varargout  cell array for returning output args (see VARARGOUT);
% hObject    handle to figure
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)

% Get default command line output from handles structure
varargout{1} = handles.output;


% --- Executes on button press in image_button.
function I = image_button_Callback(hObject, eventdata, handles)
% hObject    handle to image_button (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)

[FileName_img,PathName] = uigetfile('*.jpg','Select the MATLAB code file','MultiSelect', 'on');
    I=imread(FileName_img);%read image
    set(findobj('Tag','indicatior_i'),'BackgroundColor',[0 .5 0])
    set(findobj('Tag','image_button'),'UserData',I);
    h=findobj('Type','axes','Tag','pic');
    axes(h)
    imshow(I) %show image

% --- Executes on button press in audio_button.
function audio_button_Callback(hObject, eventdata, handles)
% hObject    handle to audio_button (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)
[FileName_snd,PathName] = uigetfile('*.wav','Select the MATLAB code file','MultiSelect', 'on');
    [mfk,fs]=wavread(FileName_snd);
    audio_file = struct('sound',mfk,'freq',fs);
    set(findobj('Tag','indicator_a'),'BackgroundColor',[0 .5 0])
    set(findobj('Tag','audio_button'),'UserData',audio_file);
    



function tempo_Callback(hObject, eventdata, handles)
% hObject    handle to tempo (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)

% Hints: get(hObject,'String') returns contents of tempo as text
%        str2double(get(hObject,'String')) returns contents of tempo as a double


% --- Executes during object creation, after setting all properties.
function tempo_CreateFcn(hObject, eventdata, handles)
% hObject    handle to tempo (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    empty - handles not created until after all CreateFcns called

% Hint: edit controls usually have a white background on Windows.
%       See ISPC and COMPUTER.
if ispc && isequal(get(hObject,'BackgroundColor'), get(0,'defaultUicontrolBackgroundColor'))
    set(hObject,'BackgroundColor','white');
end


% --- Executes on button press in play_button.
function play_button_Callback(hObject, eventdata, handles)
global mfk fs I J points Tempo c l

% hObject    handle to play_button (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)
    guidata(hObject, handles);
    
%load Tempo
    Tempo_str = get(findobj('Tag','tempo'),'String');
    Tempo = 60/eval(Tempo_str) %load Tempo
   
%Bring in Image
    I= get(findobj('Tag','image_button'),'UserData');
    
    %figure(1)
%     iptsetpref('ImshowBorder','tight');
%     set(0,'DefaultFigureMenu','none');
%     format compact;

    
%Bring in Audio
    audio = get(findobj('Tag','audio_button'),'UserData');
    mfk = audio.sound;
    fs = audio.freq;
    
%Process Sonification    
    J=I;
    hold on
    
    [c,l] = ginput
    mouseMove();
    

% --- Executes on button press in stop_button.
function stop_button_Callback(hObject, eventdata, handles)
% hObject    handle to stop_button (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)


% --- Executes on button press in checkbox_i.
function checkbox_i_Callback(hObject, eventdata, handles)
% hObject    handle to checkbox_i (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)

% Hint: get(hObject,'Value') returns toggle state of checkbox_i


% --- Executes on button press in checkbox_a.
function checkbox_a_Callback(hObject, eventdata, handles)
% hObject    handle to checkbox_a (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    structure with handles and user data (see GUIDATA)

% Hint: get(hObject,'Value') returns toggle state of checkbox_a


% --- Executes during object creation, after setting all properties.
function pix_CreateFcn(hObject, eventdata, handles)
% hObject    handle to pix (see GCBO)
% eventdata  reserved - to be defined in a future version of MATLAB
% handles    empty - handles not created until after all CreateFcns called

% Hint: place code in OpeningFcn to populate pix
